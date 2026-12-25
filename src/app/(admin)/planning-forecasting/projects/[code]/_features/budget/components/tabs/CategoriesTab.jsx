'use client'

import { useState, useCallback, useMemo } from 'react'
import {
  ActionConfirmModal,
  AppButton,
  ModelHistoryButton,
  SmartTableSection,
  showToast,
  useModal,
  useWorkspaceList,
} from '@/core'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { budgetCategoryApi } from '../../utils/budgetApi'
import BudgetCategoryModal from '../modals/BudgetCategoryModal'
import useCategoryTableConfig from '../../hooks/useCategoryTableConfig'

export default function CategoriesView({ projectCode, can, openHistory }) {
  const createEditModal = useModal()
  const deleteModal = useModal()

  const [seeding, setSeeding] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [selected, setSelected] = useState(null)

  // Retrieve accounts configuration options to map account IDs to labels in the list
  const {
    accounts = [],
    initLoading: utilsLoading,
  } = useModuleUtils(
    budgetCategoryApi.utils,
    {
      accounts: { default: [], deps: [projectCode] },
    },
    { skipMount: true }
  )

  const accountOptions = useOpt(accounts, 'id', (item) =>
    item.code ? `${item.code} - ${item.name}` : item.name
  )

  const {
    rows: categories,
    pagination,
    loading,
    reload: loadCategories,
    pageSize,
    patchUrl,
  } = useWorkspaceList({
    queryKey: ['pf-budget-categories', projectCode],
    queryFn: ({ page, pageSize: size }) =>
      budgetCategoryApi.list(projectCode, {
        page,
        page_size: size,
      }),
    enabled: Boolean(projectCode),
    defaultPageSize: 20,
    errorMessage: 'Failed to load budget categories.',
  })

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
    can,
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
      await budgetCategoryApi.seedDefaults()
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
        can={can}
        pagination={pagination}
        tableLoading={loading || utilsLoading}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: sz, page: '1' })}
        onPageChange={(p) => patchUrl({ page: p })}
        company="all"
        emptyText="No budget categories found."
        headerActions={headerActions}
        title="Categories List"
        titleIcon="solar:widget-broken"
      />

      <BudgetCategoryModal
        show={createEditModal.open}
        onHide={createEditModal.hide}
        record={selected}
        projectCode={projectCode}
        onSuccess={loadCategories}
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        actionTimeName="Deleting..."
        variant="danger"
        icon="solar:trash-bin-minimalistic-broken"
        title="Delete Budget Category"
        message="Are you sure you want to delete this budget category?"
        itemName={selected?.name}
        submitting={deleting}
      />
    </>
  )
}
