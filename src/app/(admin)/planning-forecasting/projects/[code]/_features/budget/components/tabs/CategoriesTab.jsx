'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { budgetCategoryApi } from '../../utils/budgetApi'
import BudgetCategoryModal from '../modals/BudgetCategoryModal'
import useCategoryTableConfig from '../../hooks/useCategoryTableConfig'

export default function CategoriesView({ companyId, can, openHistory }) {
  const createEditModal = useModal()
  const deleteModal = useModal()

  const [seeding, setSeeding] = useState(false)
  const [deleting, setDeleting] = useState(false)
  
  const {
    pageNo: page,
    pageSize,
    patchUrl,
  } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: () => {},
    defaultPageSize: 20,
  })
  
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

  const accountOptions = useOpt(accounts, 'id', (item) =>
    item.code ? `${item.code} - ${item.name}` : item.name
  )

  // Define API listing wrapper for useFetchList
  const fetchCategoriesApi = useCallback((cId, size, pageNum) => {
    return budgetCategoryApi.list(cId, {
      page: pageNum,
      page_size: size,
    })
  }, [])

  const {
    dataList: categories,
    pagination,
    loading,
    fetchList,
  } = useFetchList(fetchCategoriesApi)

  const loadCategories = useCallback(() => {
    fetchList(companyId, page, pageSize)
  }, [fetchList, companyId, page, pageSize])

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

  const onHistory = useCallback(
    (row) => {
      openHistory(() => budgetCategoryApi.history(row.id), `Category: ${row.name}`)
    },
    [openHistory]
  )

  // Get table columns and actions configuration using the custom hook
  const { columns, actions } = useCategoryTableConfig({
    canUpdate: can.update,
    canDelete: can.delete,
    canAuditView: can.auditView,
    accountOptions,
    onEdit,
    onDelete,
    onHistory,
  })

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
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: sz, page: '1' })}
        onPageChange={(p) => patchUrl({ page: p })}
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
