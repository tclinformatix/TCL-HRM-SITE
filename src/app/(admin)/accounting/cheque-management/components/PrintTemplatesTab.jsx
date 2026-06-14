import { useState, useEffect, useCallback } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import ChequeTemplateModal from '../modals/ChequeTemplateModal'
import { chequeApi } from '../utils/chequeApi'
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi'
import { toArray } from '../utils/helper'

/** Manage per-bank cheque print templates (positions + calibration). */
const PrintTemplatesTab = ({ companyId, uiPermissions, showAlert }) => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [banks, setBanks] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [busy, setBusy] = useState(false)

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      const [res, bankRes] = await Promise.all([
        chequePrintApi.templates.fetch(companyId),
        chequeApi.lookups.banks(companyId).catch(() => ({ results: [] })),
      ])
      setItems(toArray(res?.data ?? res?.results ?? res))
      setBanks(toArray(bankRes?.results ?? bankRes?.data ?? bankRes))
    } catch (e) {
      showAlert(`Failed to load templates: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const filtered = search.trim()
    ? items.filter((t) => [t.name, t.bank_name].some((v) => v?.toLowerCase?.().includes(search.trim().toLowerCase())))
    : items

  const setDefault = async (t) => {
    try { setBusy(true); await chequePrintApi.templates.setDefault(t.id, companyId); showAlert('Default set', 'success'); await fetchData() }
    catch (e) { showAlert(e.message, 'danger') } finally { setBusy(false) }
  }

  const testPrint = async (t) => {
    try { const blob = await chequePrintApi.templates.testPrint(t.id, companyId); openPdfBlob(blob) }
    catch (e) { showAlert(e.message, 'danger') }
  }

  const confirmDelete = async () => {
    try { setBusy(true); setDeleteError(''); await chequePrintApi.templates.delete(toDelete.id, companyId); showAlert('Template deleted', 'success'); setToDelete(null); await fetchData() }
    catch (e) { setDeleteError(e.message) } finally { setBusy(false) }
  }

  const columns = [
    { key: 'name', header: 'Template', render: (r) => <strong>{r.name}</strong> },
    { key: 'bank_name', header: 'Bank', render: (r) => r.bank_name || <span className="text-muted">Company-wide</span> },
    { key: 'size', header: 'Size (mm)', render: (r) => `${r.page_width_mm} × ${r.page_height_mm}` },
    { key: 'cal', header: 'Calibration', render: (r) => `${r.calibration_offset_x}, ${r.calibration_offset_y}` },
    { key: 'is_default', header: 'Default', render: (r) => r.is_default ? <Badge bg="success">Default</Badge> : '—' },
    { key: 'is_active', header: 'Status', render: (r) => <Badge bg={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge> },
    {
      key: 'actions', header: 'Actions', style: { width: 180 },
      render: (r) => (
        <div className="d-flex gap-1">
          <Button variant="soft-secondary" size="sm" title="Test print" onClick={() => testPrint(r)}><IconifyIcon icon="solar:printer-2-broken" /></Button>
          {uiPermissions.canUpdate && <Button variant="soft-primary" size="sm" title="Edit" onClick={() => { setEditing(r); setShowModal(true) }}><IconifyIcon icon="solar:pen-2-broken" /></Button>}
          {uiPermissions.canUpdate && !r.is_default && <Button variant="soft-success" size="sm" title="Set default" disabled={busy} onClick={() => setDefault(r)}><IconifyIcon icon="solar:star-broken" /></Button>}
          {uiPermissions.canDelete && <Button variant="soft-danger" size="sm" title="Delete" onClick={() => { setToDelete(r); setDeleteError('') }}><IconifyIcon icon="solar:trash-bin-minimalistic-broken" /></Button>}
        </div>
      ),
    },
  ]

  return (
    <>
      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search templates…"
        canCreate={uiPermissions.canCreate}
        onCreate={() => { setEditing(null); setShowModal(true) }}
        createLabel="New Template"
        emptyIcon="solar:ruler-pen-broken"
        emptyTitle="No print templates"
        emptySubtitle="Create a coordinate template per bank to overlay-print cheques on pre-printed stock."
        footerNote={`Showing ${filtered.length} template(s)`}
      />

      <ChequeTemplateModal
        show={showModal}
        template={editing}
        companyId={companyId}
        banks={banks}
        onHide={() => setShowModal(false)}
        onSaved={() => { setShowModal(false); fetchData() }}
        showAlert={showAlert}
      />

      <DeleteConfirmModal
        show={!!toDelete}
        onHide={() => { setToDelete(null); setDeleteError('') }}
        onConfirm={confirmDelete}
        title="Delete Print Template"
        message="Delete this cheque print template? Printed cheques keep their audit log."
        itemName={toDelete?.name || ''}
        submitting={busy}
        error={deleteError}
      />
    </>
  )
}

export default PrintTemplatesTab
