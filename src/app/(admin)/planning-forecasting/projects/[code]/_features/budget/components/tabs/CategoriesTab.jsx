'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import useModuleUtils from '@/hooks/useModuleUtils'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { budgetCategoryApi } from '../../utils/budgetApi'
import BudgetCategoryModal from '../modals/BudgetCategoryModal'

export default function CategoriesView({ companyId, can, openHistory }) {
  const createEditModal = useModal()
  const deleteModal = useModal()

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [deleting, setDeleting] = useState(false)
  
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [searchText, setSearchText] = useState('')
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  
  const [selected, setSelected] = useState(null)

  // Retrieve accounts configuration options to map account IDs to labels in the list
  const {
    accounts = [],
    initLoading: utilsLoading,
  } = useModuleUtils(
    budgetCategoryApi.utils,
    {
      accounts: { default: [], deps: [companyId] },
    },
    { companyId, skipMount: true }
  )

  const accountMap = useMemo(() => {
    const map = {}
    accounts.forEach((a) => {
      map[String(a.id)] = a.code ? `${a.code} - ${a.name}` : a.name
    })
    return map
  }, [accounts])

  const loadCategories = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const d = await budgetCategoryApi.list(companyId, {
        page,
        page_size: pageSize,
        search: searchText.trim() || undefined,
      })
      setCategories(d?.results || [])
      setPagination({
        currentPage: d?.current_page ?? 1,
        totalPage: d?.total_pages ?? 1,
        totalRecords: d?.count ?? 0,
        pageSize: d?.page_size ?? 20,
      })
    } catch (err) {
      showToast(err.message || 'Failed to load categories', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, page, pageSize, searchText])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const onCreate = () => {
    setSelected(null)
    createEditModal.show()
  }

  const onEdit = (row) => {
    setSelected(row)
    createEditModal.show()
  }

  const onDelete = (row) => {
    setSelected(row)
    deleteModal.show()
  }

  const handleConfirmDelete = async () => {
    if (!selected) return
    setDeleting(true)
    try {
      await budgetCategoryApi.remove(selected.id)
      showToast('Category deleted successfully.', 'success')
      deleteModal.hide()
      setSelected(null)
      loadCategories()
    } catch (err) {
      showToast(err.message || 'Failed to delete category.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const handleSeedDefaults = async () => {
    setSeeding(true)
    try {
      await budgetCategoryApi.seedDefaults(companyId)
      showToast('Default categories seeded.', 'success')
      loadCategories()
    } catch (err) {
      showToast(err.message || 'Failed to seed defaults.', 'danger')
    } finally {
      setSeeding(false)
    }
  }

  const columns = useMemo(() => [
    { key: 'name', label: 'Name', render: (val) => <span className="fw-medium text-dark">{val}</span> },
    { key: 'code', label: 'Code', render: (val) => (val ? <span className="font-monospace small">{val}</span> : '—') },
    { key: 'cost_nature', label: 'Cost Nature', render: (val) => <span className="text-uppercase small">{val}</span> },
    { key: 'parent_name', label: 'Parent' },
    {
      key: 'default_gl_account',
      label: 'Default GL Account',
      render: (val, row) => {
        if (row.default_gl_account_name) return row.default_gl_account_name
        if (!val) return '—'
        return accountMap[String(val)] || val || '—'
      }
    },
    {
      key: 'is_active',
      label: 'Status',
      align: 'center',
      render: (val) => (
        <Badge bg={val ? 'success' : 'secondary'}>
          {val ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ], [accountMap])

  const actions = useMemo(() => [
    {
      key: 'edit',
      label: 'Edit',
      icon: 'solar:pen-2-broken',
      variant: 'soft-primary',
      visible: can.update,
      onClick: onEdit,
    },
    {
      key: 'delete',
      label: 'Delete',
      icon: 'solar:trash-bin-trash-broken',
      variant: 'soft-danger',
      visible: can.delete,
      onClick: onDelete,
    },
    {
      key: 'history',
      label: 'History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: can.auditView,
      onClick: (row) => openHistory(() => budgetCategoryApi.history(row.id), `Category: ${row.name}`),
    }
  ], [can.update, can.delete, can.auditView, openHistory])

  const headerActions = useMemo(() => (
    <div className="d-flex align-items-center gap-2">
      {can.create && (
        <AppButton
          variant="soft-secondary"
          size="sm"
          icon="solar:magic-stick-3-broken"
          loading={seeding}
          onClick={handleSeedDefaults}
          title="Seed default categories for the company"
        >
          Seed Defaults
        </AppButton>
      )}
      {can.create && (
        <AppButton
          variant="primary"
          size="sm"
          icon="solar:add-circle-broken"
          onClick={onCreate}
          title="Create a new budget category"
        >
          New Category
        </AppButton>
      )}
      <ModelHistoryButton
        show={can.auditViewModel}
        size="sm"
        onClick={() => openHistory(() => budgetCategoryApi.modelHistory(), 'Budget Category Model History')}
        title="View Budget Category Audit History"
      />
    </div>
  ), [can.create, can.auditViewModel, seeding, onCreate, openHistory])

  return (
    <>
      <SmartTableSection
        data={categories}
        columns={columns}
        actions={actions}
        pagination={pagination}
        tableLoading={loading || utilsLoading}
        searchText={searchText}
        onSearchChange={(v) => { setSearchText(v); setPage(1) }}
        searchPlaceholder="Search categories…"
        pageSize={pageSize}
        onPageSizeChange={(sz) => { setPageSize(sz); setPage(1) }}
        onPageChange={setPage}
        company={companyId}
        emptyText="No budget categories found."
        headerActions={headerActions}
        title="Budget Categories"
        titleIcon="solar:widget-broken"
      />

      <BudgetCategoryModal
        show={createEditModal.open}
        onHide={createEditModal.hide}
        companyId={companyId}
        record={selected}
        onSuccess={loadCategories}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleConfirmDelete}
        title="Delete Budget Category"
        message="Are you sure you want to delete this budget category?"
        itemName={selected?.name}
        submitting={deleting}
      />
    </>
  )
}
