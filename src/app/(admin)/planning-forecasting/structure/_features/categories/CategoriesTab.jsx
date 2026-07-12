'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Spinner } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { categoryApi } from '../../utils/structureApi'
import CategoryModal from './components/CategoryModal'

const PAGE_SIZE = 10

export default function CategoriesTab({ companyId }) {
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-categories')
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
      const data = await categoryApi.list(companyId)
      setRows(data?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load categories.', 'danger')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const categoryOptions = useMemo(
    () => rows.map((r) => ({ value: String(r.id), label: r.name })),
    [rows],
  )

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => (r.name || '').toLowerCase().includes(q) || (r.code || '').toLowerCase().includes(q))
  }, [rows, searchText])

  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page])
  const pagination = useMemo(() => ({ currentPage: page, totalPage: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), totalRecords: filtered.length }), [page, filtered.length])

  const onCreate = () => { setSelected(null); editModal.show() }
  const onEdit = (row) => { setSelected(row); editModal.show() }
  const onDelete = (row) => { setSelected(row); deleteModal.show() }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await categoryApi.remove(selected.id)
      showToast('Category deleted.', 'success')
      deleteModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete category.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo(() => [
    { key: 'name', label: 'Category', whiteSpace: 'normal', width: 260, render: (v) => <span className="fw-medium">{v || '—'}</span> },
    { key: 'code', label: 'Code', render: (v) => (v ? <span className="font-monospace">{v}</span> : '—') },
    { key: 'parent_category_name', label: 'Parent', render: (v, r) => v || r.parent_name || '—' },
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
    return <AccessDeniedView tabName="Categories" />
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" disabled={!companyId} onClick={onCreate}>
            New Category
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
        searchPlaceholder="Search categories…"
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        company={companyId}
        emptyText="No categories yet."
        selectCompanyText="Select a company first."
      />

      <CategoryModal
        show={editModal.open}
        onHide={editModal.hide}
        companyId={companyId}
        record={selected}
        categoryOptions={categoryOptions.filter((o) => o.value !== String(selected?.id))}
        onSuccess={load}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={confirmDelete}
        title="Delete Category"
        message="Are you sure you want to delete this category?"
        itemName={selected?.name}
        submitting={deleting}
      />
    </>
  )
}
