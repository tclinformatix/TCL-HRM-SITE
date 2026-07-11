'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import StatusBadge from '@/components/planning/StatusBadge'
import { businessUnitApi, categoryApi, strategicGoalApi } from '../utils/structureApi'
import ReferenceModal from './ReferenceModal'

const API = { 'business-unit': businessUnitApi, category: categoryApi, 'strategic-goal': strategicGoalApi }
const PAGE_SIZE = 10

/** Generic list + CRUD tab for company-scoped reference data (BUs / Categories / Goals). */
const ReferenceTab = ({ kind, companyId, can, portfolioOptions = [] }) => {
  const api = API[kind]
  const [rows, setRows] = useState([])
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
      const data = await api.list(companyId)
      setRows(data?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load.', 'danger')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [api, companyId])

  useEffect(() => { load() }, [load])

  const categoryOptions = useMemo(
    () => (kind === 'category' ? rows.map((r) => ({ value: String(r.id), label: r.name })) : []),
    [kind, rows],
  )

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => (r.name || r.title || '').toLowerCase().includes(q) || (r.code || '').toLowerCase().includes(q))
  }, [rows, searchText])

  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const onCreate = () => { setSelected(null); editModal.show() }
  const onEdit = (row) => { setSelected(row); editModal.show() }
  const onDelete = (row) => { setSelected(row); deleteModal.show() }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await api.remove(selected.id)
      showToast('Deleted.', 'success')
      deleteModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo(() => {
    if (kind === 'strategic-goal') {
      return [
        { key: 'title', label: 'Goal', whiteSpace: 'normal', width: 240, render: (v) => <span className="fw-medium">{v || '—'}</span> },
        { key: 'target_metric', label: 'Metric', render: (v) => v || '—' },
        { key: 'target_value', label: 'Target', align: 'end', render: (v, r) => (v != null ? `${v}${r.unit ? ` ${r.unit}` : ''}` : '—') },
        { key: 'target_date', label: 'Target Date', align: 'center', render: (v) => (v ? formatDate(v) : '—') },
        { key: 'status', label: 'Status', align: 'center', render: (v, r) => <StatusBadge value={v} status_display={r.status_display} /> },
      ]
    }
    if (kind === 'category') {
      return [
        { key: 'name', label: 'Category', whiteSpace: 'normal', width: 260, render: (v) => <span className="fw-medium">{v || '—'}</span> },
        { key: 'code', label: 'Code', render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
        { key: 'parent_category_name', label: 'Parent', render: (v, r) => v || r.parent_name || '—' },
      ]
    }
    return [
      { key: 'name', label: 'Business Unit', whiteSpace: 'normal', width: 260, render: (v) => <span className="fw-medium">{v || '—'}</span> },
      { key: 'code', label: 'Code', render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
      { key: 'is_active', label: 'Active', align: 'center', render: (v) => <Badge bg={v ? 'success' : 'secondary'}>{v ? 'Active' : 'Inactive'}</Badge> },
    ]
  }, [kind])

  const actions = useMemo(
    () => [
      { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-primary', visible: can.update, onClick: onEdit },
      { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-trash-broken', variant: 'soft-danger', visible: can.delete, onClick: onDelete },
    ],
    [can.update, can.delete], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const label = kind === 'strategic-goal' ? 'Strategic Goal' : kind === 'category' ? 'Category' : 'Business Unit'

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={onCreate}>
            New {label}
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
        searchPlaceholder={`Search ${label.toLowerCase()}s…`}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        company={companyId}
        emptyText={`No ${label.toLowerCase()}s yet.`}
        selectCompanyText="Select a company first."
      />

      <ReferenceModal
        show={editModal.open}
        onHide={editModal.hide}
        kind={kind}
        companyId={companyId}
        record={selected}
        categoryOptions={categoryOptions.filter((o) => o.value !== String(selected?.id))}
        portfolioOptions={portfolioOptions}
        onSuccess={load}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={confirmDelete}
        title={`Delete ${label}`}
        message={`Are you sure you want to delete this ${label.toLowerCase()}?`}
        itemName={selected?.name || selected?.title}
        submitting={deleting}
      />
    </>
  )
}

export default ReferenceTab
