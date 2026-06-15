import { useState, useEffect, useCallback } from 'react'
import { Badge, Button, Card, CardHeader, CardBody, Form, InputGroup } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { usePrintTemplateTableConfig } from '../hooks/usePrintTemplateTableConfig'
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

  const columns = usePrintTemplateTableConfig({
    uiPermissions,
    busy,
    testPrint,
    setEditing,
    setShowModal,
    setDefault,
    setToDelete,
    setDeleteError,
  })

  return (
    <>
      <div className="p-3">
        <Card className="border mb-2">
          <CardHeader className="py-2 border-bottom">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <small className="text-muted">
                Showing {filtered.length} template(s)
              </small>

              <div className="d-flex gap-2 align-items-center">
                <div style={{ maxWidth: 350, width: '100%' }}>
                  <InputGroup size="sm">
                    <InputGroup.Text className="bg-light border-end-0">
                      <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                    </InputGroup.Text>
                    <Form.Control
                      className="border-start-0 bg-light"
                      placeholder="Search templates…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                      <Button variant="outline-secondary" size="sm" onClick={() => setSearch('')}>
                        <IconifyIcon icon="solar:close-circle-broken" />
                      </Button>
                    )}
                  </InputGroup>
                </div>

                {uiPermissions.canCreate && (
                  <Button variant="primary" size="sm" style={{ height: 32 }} className="d-inline-flex align-items-center justify-content-center" onClick={() => { setEditing(null); setShowModal(true) }}>
                    <IconifyIcon icon="solar:plus-broken" className="me-1" /> New Template
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardBody className="p-0">
            <TableView
              data={filtered}
              columns={columns}
              loading={loading}
              emptyText="No print templates found."
              onRowClick={(r) => {
                if (uiPermissions.canUpdate) {
                  setEditing(r)
                  setShowModal(true)
                }
              }}
              rowClassName={() => uiPermissions.canUpdate ? 'cursor-pointer' : ''}
            />
          </CardBody>
        </Card>
      </div>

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
