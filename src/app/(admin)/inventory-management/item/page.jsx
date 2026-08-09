'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { itemApi, itemBulkApi } from './utils/itemApi'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import { itemCategoryApi } from '../item-category/utils/itemCategoryApi'
import { itemSubcategoryApi } from '../item-sub-category/utils/itemSubcategoryApi'
import ItemFilters from './components/ItemFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useItemTableConfig } from './hooks/useItemTableConfig'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateItemModal from './modals/CreateItemModal'
import CloneItemModal from './modals/CloneItemModal'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import ItemSummarySection from './components/ItemSummarySection'

const ItemsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // Load parent item permissions
  const { loading: permissionsLoading, can } = useModulePermissions('item', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'
  ])
  const { loading: categoryPermissionsLoading, can: categoryCan } = useModulePermissions('item-category', ['create'])
  const { loading: subCategoryPermissionsLoading, can: subCategoryCan } = useModulePermissions('item-sub-category', ['create'])
  const { can: reportsCan } = useModulePermissions('inventory-reports', ['export'])

  // Selected company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')
  const categoryId = searchParams.get('category_id') || ''
  const [categoryAccountList, setCategoryAccountList] = useState([])
  const [creatingCategory, setCreatingCategory] = useState(false)

  const fetchUtils = useCallback((companyId, selectedCategoryId) => {
    return itemApi.getUtils(companyId, selectedCategoryId)
  }, [])

  // Utils fetch for initial mount and options lookup
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
    categories = [],
    sub_categories = [],
    uoms = [],
    warehouses = [],
    tax_codes = [],
    valuation_method = {},
  } = useModuleUtils(
    fetchUtils,
    {
      companies: [],
      categories: { default: [], deps: [company] },
      sub_categories: { default: [], deps: [company, categoryId] },
      uoms: { default: [], key: 'uom', deps: [company] },
      warehouses: { default: [], deps: [company] },
      tax_codes: { default: [], deps: [company] },
      valuation_method: { default: {}, deps: [company] },
    },
    { companyId: company, setCompanyId: setCompany },
  )

  useEffect(() => {
    if (!company || !categoryCan.create) {
      setCategoryAccountList([])
      return
    }

    let cancelled = false
    const fetchCategoryAccounts = async () => {
      try {
        const utils = await itemCategoryApi.getUtils(company)
        if (!cancelled) {
          setCategoryAccountList(Array.isArray(utils?.accounts) ? utils.accounts : [])
        }
      } catch (err) {
        if (!cancelled) {
          setCategoryAccountList([])
          showToast(err.message || 'Failed to load item category account options.', 'danger')
        }
      }
    }

    fetchCategoryAccounts()
    return () => {
      cancelled = true
    }
  }, [company, categoryCan.create])

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList: items,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchItems,
  } = useFetchList(itemApi.list, {
    errorMessage: 'Failed to fetch items.',
  })

  // Filters and URL state using global hook
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange: baseHandleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['category_id', 'sub_category_id', 'is_active', 'is_stock_item', 'is_service', 'is_producible', 'is_tool'],
  })

  const handleFilterChange = useCallback((key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id'])
      return
    }
    baseHandleFilterChange(key, value)
  }, [baseHandleFilterChange, patchUrl])

  // Selection states
  const [selectedIds, setSelectedIds] = useState([])
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const handleToggleSelectionMode = useCallback(() => {
    setIsSelectionMode((prev) => !prev)
    setSelectedIds([])
  }, [])
  const [showSummary, setShowSummary] = useState(false)

  // Local modals and clone state
  const createModal = useModal()
  const cloneModal = useModal()
  const [selectedItem, setSelectedItem] = useState(null)

  // Bulk operation triggers
  const bulkActivateConfirmModal = useModal()
  const bulkDeactivateConfirmModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Item',
    basePath: '/inventory-management/item',
    selectedCompany: company,
    deleteApiFn: itemApi.delete,
    historyApiFn: itemApi.getHistory,
    modelHistoryApiFn: itemApi.getModelHistory,
    onDeleteSuccess: () => {
      refetchUtils()
      fetchItems(company, pageNo, pageSize, activeFilters)
    },
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchItems(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchItems, initLoading])

  // Auto-open create modal if create=true is in URL
  useEffect(() => {
    if (!initLoading && searchParams.get('create') === 'true') {
      createModal.show()
      patchUrl({}, ['create'])
    }
  }, [initLoading, searchParams, createModal, patchUrl])

  // Bulk operations selection
  const isAllSelected = useMemo(() => {
    return items.length > 0 && items.every((i) => selectedIds.includes(i.id))
  }, [items, selectedIds])

  const handleSelectAll = useCallback(
    (checked) => {
      if (checked) {
        const allIdsOnPage = items.map((i) => i.id)
        setSelectedIds((prev) => Array.from(new Set([...prev, ...allIdsOnPage])))
      } else {
        const allIdsOnPage = items.map((i) => i.id)
        setSelectedIds((prev) => prev.filter((id) => !allIdsOnPage.includes(id)))
      }
    },
    [items],
  )

  const handleSelectRow = useCallback((id, checked) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id])
    } else {
      setSelectedIds((prev) => prev.filter((x) => x !== id))
    }
  }, [])

  const handleCreateCategoryFromItemModal = async (payload) => {
    if (!categoryCan.create) return null
    setCreatingCategory(true)
    try {
      const created = await itemCategoryApi.create(payload)
      refetchUtils()
      return created
    } catch (err) {
      showToast(err.message || 'Failed to create item category.', 'danger')
      return null
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleCreateSubCategoryFromItemModal = async (payload) => {
    if (!subCategoryCan.create) return null
    try {
      const created = await itemSubcategoryApi.create(payload)
      refetchUtils()
      return created
    } catch (err) {
      showToast(err.message || 'Failed to create item subcategory.', 'danger')
      return null
    }
  }
  // Create Form submission
  const handleCreateItem = async (data) => {
    setSubmitting(true)
    try {
      const res = await itemApi.create(data)
      showToast('Item created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/item/${res.id}?company=${company}`)
      } else {
        refetchUtils()
        fetchItems(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Clone Form submission
  const handleCloneItem = async (data) => {
    if (!selectedItem?.id) return
    setSubmitting(true)
    try {
      await itemApi.clone(selectedItem.id, data)
      showToast('Item cloned successfully.', 'success')
      cloneModal.hide()
      setSelectedItem(null)
      fetchItems(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to clone item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Bulk status updates
  const handleBulkActivate = async () => {
    if (selectedIds.length === 0) return
    setSubmitting(true)
    try {
      await itemApi.bulkActivate(selectedIds)
      showToast(`${selectedIds.length} items activated successfully.`, 'success')
      bulkActivateConfirmModal.hide()
      setSelectedIds([])
      fetchItems(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to activate items.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBulkDeactivate = async () => {
    if (selectedIds.length === 0) return
    setSubmitting(true)
    try {
      await itemApi.bulkDeactivate(selectedIds)
      showToast(`${selectedIds.length} items deactivated successfully.`, 'success')
      bulkDeactivateConfirmModal.hide()
      setSelectedIds([])
      fetchItems(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to deactivate items.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Option Mappings via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptions = useOpt(categories, 'id', 'name')
  const subCategoryOptions = useOpt(sub_categories, 'id', 'name')
  const uomOptions = useOpt(uoms, 'id', (u) => `${u.name} (${u.symbol})`)
  const warehouseOptions = useOpt(warehouses, 'id', 'name')
  const taxCodeOptions = useOpt(tax_codes, 'id', 'name')
  const categoryAccountOptions = useOpt(categoryAccountList, 'id', (account) => (account.code ? `${account.name} (${account.code})` : account.name))

  // Valuation Methods array mapped dynamically
  const valuationMethodOptionsList = useMemo(() => {
    return Object.entries(valuation_method || {}).map(([value, label]) => ({
      value,
      label,
    }))
  }, [valuation_method])

  // Table Configuration
  const { columns, actions, searchPlaceholder } = useItemTableConfig({
    selectedIds,
    onSelectRow: handleSelectRow,
    isAllSelected,
    onSelectAll: handleSelectAll,
    onView: recordActions.handleView,
    onClone: (row) => {
      setSelectedItem(row)
      cloneModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  // Bulk Operations Actions in Filter section
  const bulkActionsSection = useMemo(() => {
    if (!isSelectionMode) return null
    const hasSelection = selectedIds.length > 0
    return (
      <div className="d-flex align-items-center gap-2 ms-4">
        <span className="text-muted fs-12 fw-semibold">{hasSelection ? `${selectedIds.length} selected` : 'Select items below'}</span>
        {can.update && (
          <>
            <AppButton
              variant="success"
              size="sm"
              onClick={bulkActivateConfirmModal.show}
              disabled={!hasSelection}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}>
              <IconifyIcon icon="solar:check-read-broken" className="fs-16" /> Activate
            </AppButton>
            <AppButton
              variant="danger"
              size="sm"
              disabled={!hasSelection}
              onClick={bulkDeactivateConfirmModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}>
              <IconifyIcon icon="solar:close-circle-broken" className="fs-16" /> Deactivate
            </AppButton>
          </>
        )}
      </div>
    )
  }, [selectedIds, can.update, isSelectionMode, bulkActivateConfirmModal.show, bulkDeactivateConfirmModal.show])

  const filteredColumns = useMemo(() => {
    if (!isSelectionMode) {
      return columns.filter((col) => col.key !== 'checkbox')
    }
    return columns
  }, [columns, isSelectionMode])

  return (
    <PageAccessGuard featureName="item" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || categoryPermissionsLoading || subCategoryPermissionsLoading || initLoading}
        subName="Inventory Management"
        title="Items"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title="Items" />
        <Row>
          <Col xl={12}>
            <ItemFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              categoryOptions={categoryOptions}
              subcategoryOptions={subCategoryOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              can={can}
              onBulkUpload={bulkUploadModal.show}
              onBulkHistory={bulkHistoryModal.show}
              canExport={Boolean(reportsCan?.export)}
            />

            {company && (
              <div className="d-flex justify-content-end mb-3">
                <button
                  type="button"
                  onClick={() => setShowSummary(!showSummary)}
                  className="btn btn-link text-decoration-none d-inline-flex align-items-center gap-1.5 text-primary p-0 fs-13 fw-semibold shadow-none border-0 gap-1">
                  <IconifyIcon icon={showSummary ? 'solar:eye-closed-broken' : 'solar:eye-broken'} className="fs-16" />
                  {showSummary ? 'Hide Analytics' : 'Show Analytics'}
                </button>
              </div>
            )}

            {showSummary && (
              <ItemSummarySection companyId={company} onCategorySelect={(categoryId) => handleFilterChange('category_id', categoryId)} />
            )}

            <SmartTableSection
              data={items}
              columns={filteredColumns}
              actions={actions}
              can={can}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={recordActions.handleView}
              emptyText="No Items Found."
              selectCompanyText="Select A Company To Load Items."
              searchActions={
                company ? (
                  <AppButton
                    variant={isSelectionMode ? 'danger' : 'outline-primary'}
                    size="sm"
                    onClick={handleToggleSelectionMode}
                    style={{ height: 32 }}
                    className="d-inline-flex align-items-center gap-1">
                    <IconifyIcon icon={isSelectionMode ? 'solar:close-circle-broken' : 'solar:checklist-minimalistic-broken'} className="fs-16" />
                    {isSelectionMode ? 'Cancel Selection' : 'Select Items'}
                  </AppButton>
                ) : null
              }
              bulkActionsSection={bulkActionsSection}
            />
          </Col>
        </Row>

        <CreateItemModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateItem}
          company={company}
          categoryOptions={categoryOptions}
          uomOptions={uomOptions}
          valuationMethodOptions={valuationMethodOptionsList}
          warehouseOptions={warehouseOptions}
          taxCodeOptions={taxCodeOptions}
          submitting={submitting}
          canCreateCategory={categoryCan.create}
          canCreateSubCategory={subCategoryCan.create}
          categoryAccountOptions={categoryAccountOptions}
          onCreateCategory={handleCreateCategoryFromItemModal}
          onCreateSubCategory={handleCreateSubCategoryFromItemModal}
          creatingCategory={creatingCategory}
          initialFilters={activeFilters}
        />

        <CloneItemModal
          show={cloneModal.open}
          onHide={() => {
            cloneModal.hide()
            setSelectedItem(null)
          }}
          onSubmit={handleCloneItem}
          item={selectedItem}
          submitting={submitting}
        />

        {/* Bulk Activate Action Confirmation */}
        <ActionConfirmModal
          show={bulkActivateConfirmModal.open}
          onHide={bulkActivateConfirmModal.hide}
          onConfirm={handleBulkActivate}
          actionName="Activate"
          variant="success"
          icon="solar:check-read-broken"
          message={`Are you sure you want to activate the ${selectedIds.length} selected items?`}
          submitting={submitting}
        />

        {/* Bulk Deactivate Action Confirmation */}
        <ActionConfirmModal
          show={bulkDeactivateConfirmModal.open}
          onHide={bulkDeactivateConfirmModal.hide}
          onConfirm={handleBulkDeactivate}
          actionName="Deactivate"
          variant="danger"
          icon="solar:close-circle-broken"
          message={`Are you sure you want to deactivate the ${selectedIds.length} selected items?`}
          submitting={submitting}
        />

        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          api={itemBulkApi}
          company={company}
          title="Bulk Upload Items"
          onCompleted={() => {
            refetchUtils()
            fetchItems(company, pageNo, pageSize, activeFilters)
          }}
        />

        <BulkJobHistoryModal
          show={bulkHistoryModal.open}
          onHide={bulkHistoryModal.hide}
          api={itemBulkApi}
          company={company}
          title="Item Bulk Upload History"
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ItemsPage
