'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Spinner } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import StatusBadge from '@/components/planning/StatusBadge'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { strategicGoalApi, portfolioApi } from '../../utils/structureApi'
import GoalsModal from './components/GoalsModal'

const PAGE_SIZE = 10

export default function GoalsTab({ companyId }) {
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-goals')
  const [rows, setRows] = useState([])
  const [portfolioOptions, setPortfolioOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const editModal = useModal()
  const deleteModal = useModal()

  const load = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const [goalsData, portfoliosData] = await Promise.all([
        strategicGoalApi.list(companyId),
        portfolioApi.list(companyId),
      ])
      setRows(goalsData?.results || [])
      setPortfolioOptions((portfoliosData?.results || []).map((p) => ({ value: String(p.id), label: p.name })))
    } catch (err) {
      showToast(err.message || 'Failed to load goals.', 'danger')
      setRows([])
      setPortfolioOptions([])
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => (r.title || '').toLowerCase().includes(q))
  }, [rows, searchText])

  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const onCreate = () => { setSelected(null); editModal.show() }
  const onEdit = (row) => { setSelected(row); editModal.show() }
  const onDelete = (row) => { setSelected(row); deleteModal.show() }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await strategicGoalApi.remove(selected.id)
      showToast('Strategic Goal deleted.', 'success')
      deleteModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete strategic goal.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo(() => [
    { key: 'title', label: 'Goal', whiteSpace: 'normal', width: 240, render: (v) => <span className="fw-medium">{v || '—'}</span> },
    { key: 'target_metric', label: 'Metric', render: (v) => v || '—' },
    { key: 'target_value', label: 'Target', align: 'end', render: (v, r) => (v != null ? `${v}${r.unit ? ` ${r.unit}` : ''}` : '—') },
    { key: 'target_date', label: 'Target Date', align: 'center', render: (v) => (v ? formatDate(v) : '—') },
    { key: 'status', label: 'Status', align: 'center', render: (v, r) => <StatusBadge value={v} status_display={r.status_display} /> },
  ], [])

  const actions = useMemo(() => [
    { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-primary', visible: can.update, onClick: onEdit },
    { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-trash-broken', variant: 'soft-danger', visible: can.delete, onClick: onDelete },
  ], [can.update, can.delete])

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Strategic Goals" />
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={onCreate}>
            New Strategic Goal
          </AppButton>
        )}
      </div>

      <SmartTableSection
        data={paged}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={(v) => { setSearchText(v); setPage(1) }}
        searchPlaceholder="Search strategic goals…"
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        company={companyId}
        emptyText="No strategic goals yet."
        selectCompanyText="Select a company first."
      />

      <GoalsModal
        show={editModal.open}
        onHide={editModal.hide}
        companyId={companyId}
        record={selected}
        portfolioOptions={portfolioOptions}
        onSuccess={load}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={confirmDelete}
        title="Delete Strategic Goal"
        message="Are you sure you want to delete this strategic goal?"
        itemName={selected?.title}
        submitting={deleting}
      />
    </>
  )
}
