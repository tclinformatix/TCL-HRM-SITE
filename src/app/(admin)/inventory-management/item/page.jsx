'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemApi } from './utils/itemApi'
import ItemFilters from './components/ItemFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useItemTableConfig } from './hooks/useItemTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateItemModal from './modals/CreateItemModal'
import CloneItemModal from './modals/CloneItemModal'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'

const ItemsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    item: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('item', 'view'),
      create: hasPermission('item', 'create'),
      update: hasPermission('item', 'update'),
      delete: hasPermission('item', 'delete'),
      auditView: hasPermission('item', 'audit-view'),
      auditViewModel: hasPermission('item', 'audit-view-model'),
    }),
    [hasPermission],
  )

  // Search parameters
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const isActive = searchParams.get('is_active') || ''
  const isStockItem = searchParams.get('is_stock_item') || ''
  const isService = searchParams.get('is_service') || ''
  const isProducible = searchParams.get('is_producible') || ''
  const isTool = searchParams.get('is_tool') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // State
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [apiError, setApiError] = useState(null)

  // Options lists
  const [categoryOptionsList, setCategoryOptionsList] = useState([])
  const [subCategoryOptionsList, setSubCategoryOptionsList] = useState([])
  const [uomOptionsList, setUomOptionsList] = useState([])
  const [valuationMethodOptionsList, setValuationMethodOptionsList] = useState([])
  const [warehouseOptionsList, setWarehouseOptionsList] = useState([])
  const [taxCodeOptionsList, setTaxCodeOptionsList] = useState([])

  const [searchText, setSearchText] = useState(searchTextFromUrl)
  const [selectedIds, setSelectedIds] = useState([])
  const [isSelectionMode, setIsSelectionMode] = useState(false)

  // Modal triggers
  const [selectedItem, setSelectedItem] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const cloneModal = useModal()
  const deleteConfirmModal = useModal()
  const bulkActivateConfirmModal = useModal()
  const bulkDeactivateConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Load items from API
  const fetchItems = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await itemApi.list(companyId, size, pageNum, filters)
      setItems(data.results || [])
      setPagination({
        currentPage: data.current_page ?? 1,
        totalPage: data.total_pages ?? 1,
        previousPage: data.previous,
        nextPage: data.next,
        totalRecords: data.count ?? 0,
      })
      // Clear selection on page load
      setSelectedIds([])
      setApiError(null)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch items.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  // Load dropdown/filter options
  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setCategoryOptionsList([])
      setSubCategoryOptionsList([])
      setUomOptionsList([])
      setValuationMethodOptionsList([])
      setWarehouseOptionsList([])
      setTaxCodeOptionsList([])
      return
    }

    try {
      const utils = await itemApi.getUtils(companyId)
      setCategoryOptionsList(Array.isArray(utils?.categories) ? utils.categories : [])
      setSubCategoryOptionsList(Array.isArray(utils?.sub_categories) ? utils.sub_categories : [])
      setUomOptionsList(Array.isArray(utils?.uom || utils?.uoms) ? utils.uom || utils.uoms : [])
      setWarehouseOptionsList(Array.isArray(utils?.warehouses || utils?.warehouse) ? utils.warehouses || utils.warehouse : [])
      setTaxCodeOptionsList(Array.isArray(utils?.tax_codes || utils?.taxe_codes) ? utils.tax_codes || utils.taxe_codes : [])

      if (utils?.valuation_method) {
        const methods = Object.entries(utils.valuation_method).map(([value, label]) => ({
          value,
          label,
        }))
        setValuationMethodOptionsList(methods)
      } else {
        setValuationMethodOptionsList([])
      }
      setApiError(null)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  // Load companies and initial auto-select
  useEffect(() => {
    ; (async () => {
      try {
        const data = await itemApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
        setApiError(null)
      } catch (err) {
        if (err.status === 404 || err.status === 500) {
          setApiError(err)
        } else {
          showToast(err.message || 'Failed to load companies.', 'danger')
        }
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  // Construct query filters
  const activeFilters = useMemo(() => {
    const filters = {}
    if (categoryId) filters.category_id = categoryId
    if (subCategoryId) filters.sub_category_id = subCategoryId
    if (isActive) filters.is_active = isActive
    if (isStockItem) filters.is_stock_item = isStockItem
    if (isService) filters.is_service = isService
    if (isProducible) filters.is_producible = isProducible
    if (isTool) filters.is_tool = isTool
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [categoryId, subCategoryId, isActive, isStockItem, isService, isProducible, isTool, searchTextFromUrl])

  // Fetch list with debounce
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchItems(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchItems, initLoading])

  // Search sync
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Auto-open create modal if create=true is in URL
  useEffect(() => {
    if (!initLoading && searchParams.get('create') === 'true') {
      createModal.show()
      patchUrl({}, ['create'])
    }
  }, [initLoading, searchParams, createModal, patchUrl])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setItems([])
      setPagination(EMPTY_PAGINATION)
      setSelectedIds([])
      setIsSelectionMode(false)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, [
        'category_id',
        'sub_category_id',
        'is_active',
        'is_stock_item',
        'is_service',
        'is_producible',
        'is_tool',
        'search',
        'page',
      ])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    setSelectedIds([])
    setIsSelectionMode(false)
    patchUrl({}, ['category_id', 'sub_category_id', 'is_active', 'is_stock_item', 'is_service', 'is_producible', 'is_tool', 'search', 'page'])
  }, [patchUrl])

  // Bulk operation triggers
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
        fetchItems(company, page, pageSize, activeFilters)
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
      fetchItems(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to clone item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Action confirmation
  const handleDeleteItem = async () => {
    if (!selectedItem?.id) return
    setSubmitting(true)
    try {
      await itemApi.delete(selectedItem.id)
      showToast('Item deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedItem(null)
      fetchItems(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete item.', 'danger')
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
      fetchItems(company, page, pageSize, activeFilters)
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
      fetchItems(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to deactivate items.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Option Mappings via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptions = useOpt(categoryOptionsList, 'id', 'name')
  const subCategoryOptions = useOpt(subCategoryOptionsList, 'id', 'name')
  const uomOptions = useOpt(uomOptionsList, 'id', (u) => `${u.name} (${u.symbol})`)
  const warehouseOptions = useOpt(warehouseOptionsList, 'id', 'name')
  const taxCodeOptions = useOpt(taxCodeOptionsList, 'id', 'name')

  // Table Configuration
  const { columns, actions, searchPlaceholder } = useItemTableConfig({
    can,
    selectedIds,
    onSelectRow: handleSelectRow,
    isAllSelected,
    onSelectAll: handleSelectAll,
    onView: (row) => {
      router.push(`/inventory-management/item/${row.id}?company=${company}`)
    },
    onClone: (row) => {
      setSelectedItem(row)
      cloneModal.show()
    },
    onDelete: (row) => {
      setSelectedItem(row)
      deleteConfirmModal.show()
    },
    onHistory: (row) => {
      setSelectedItem(row)
      recordHistoryModal.show()
    },
  })

  // Bulk Operations Actions in Filter section
  const bulkActionsSection = useMemo(() => {
    if (!isSelectionMode) return null
    const hasSelection = selectedIds.length > 0
    return (
      <div className="d-flex align-items-center gap-2">
        <span className="text-muted fs-12 fw-semibold">
          {hasSelection ? `${selectedIds.length} selected` : 'Select items below'}
        </span>
        {can.update && (
          <>
            <Button
              variant="soft-success"
              size="sm"
              onClick={bulkActivateConfirmModal.show}
              disabled={!hasSelection}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}>
              <IconifyIcon icon="solar:check-read-broken" className="fs-16" /> Activate
            </Button>
            <Button
              variant="soft-danger"
              size="sm"
              disabled={!hasSelection}
              onClick={bulkDeactivateConfirmModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}>
              <IconifyIcon icon="solar:close-circle-broken" className="fs-16" /> Deactivate
            </Button>
          </>
        )}
      </div>
    )
  }, [selectedIds, can.update, isSelectionMode])

  const filteredColumns = useMemo(() => {
    if (!isSelectionMode) {
      return columns.filter((col) => col.key !== 'checkbox')
    }
    return columns
  }, [columns, isSelectionMode])

  if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            if (company) {
              fetchItems(company, page, pageSize, activeFilters)
              loadOptions(company)
            } else {
              window.location.reload()
            }
          }}
        />
      )
    }
  }

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Inventory Management" title="Items" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="item" requiredAction="view">
      <PageTitle title="Items" />
      <Row>
        <Col xl={12}>
          <ItemFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            categoryOptions={categoryOptions}
            subcategoryOptions={subCategoryOptions}
            filters={{
              category_id: categoryId,
              sub_category_id: subCategoryId,
              is_active: isActive,
              is_stock_item: isStockItem,
              is_service: isService,
              is_producible: isProducible,
              is_tool: isTool,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
            bulkActionsSection={bulkActionsSection}
            isSelectionMode={isSelectionMode}
            onToggleSelectionMode={() => {
              setIsSelectionMode(!isSelectionMode)
              setSelectedIds([])
            }}
          />

          <SmartTableSection
            data={items}
            columns={filteredColumns}
            actions={actions}
            searchPlaceholder={searchPlaceholder}
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={setSearchText}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={company}
            onRowClick={(row) => router.push(`/inventory-management/item/${row.id}?company=${company}`)}
            emptyText="No Items Found."
            selectCompanyText="Select A Company To Load Items."
          />
        </Col>
      </Row>

      <CreateItemModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateItem}
        company={company}
        categoryOptions={categoryOptions}
        rawSubCategories={subCategoryOptionsList}
        subCategoryOptions={subCategoryOptions}
        uomOptions={uomOptions}
        valuationMethodOptions={valuationMethodOptionsList}
        warehouseOptions={warehouseOptions}
        taxCodeOptions={taxCodeOptions}
        submitting={submitting}
        initialFilters={{
          category_id: categoryId,
          sub_category_id: subCategoryId,
          is_stock_item: isStockItem,
          is_service: isService,
          is_producible: isProducible,
          is_tool: isTool,
        }}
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

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedItem(null)
        }}
        onConfirm={handleDeleteItem}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this item?"
        itemName={selectedItem?.name}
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

      <HistoryViewModal show={modelHistoryModal.open} onHide={modelHistoryModal.hide} fetchData={itemApi.getModelHistory} />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedItem(null)
        }}
        fetchData={() => itemApi.getHistory(selectedItem?.id)}
        modelName={`Item: ${selectedItem?.name}`}
      />
    </PageAccessGuard>
  )
}

export default ItemsPage
