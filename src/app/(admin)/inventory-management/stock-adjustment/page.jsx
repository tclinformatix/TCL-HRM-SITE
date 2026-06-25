'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams, useRouter } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { toPositiveInt } from '@/utils/query'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { showToast } from '@/utils/toast'

import { stockAdjustmentApi } from './utils/stockAdjustmentApi'
import StockAdjustmentFilters from './components/StockAdjustmentFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useStockAdjustmentTableConfig } from './hooks/useStockAdjustmentTableConfig'
import StockAdjustmentCreateModal from './components/StockAdjustmentCreateModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const StockAdjustmentPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [apiError, setApiError] = useState(null)

  const [initLoading, setInitLoading] = useState(true)
  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')

  // Permission settings
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'stock-adjustment': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'],
  })

  const can = useMemo(() => ({
    view: hasPermission('stock-adjustment', 'view'),
    create: hasPermission('stock-adjustment', 'create'),
    update: hasPermission('stock-adjustment', 'update'),
    delete: hasPermission('stock-adjustment', 'delete'),
    auditView: hasPermission('stock-adjustment', 'audit-view'),
    auditViewModel: hasPermission('stock-adjustment', 'audit-view-model'),
  }), [hasPermission])

  // Filters state from URL
  const status = searchParams.get('status') || ''
  const warehouse = searchParams.get('warehouse') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const isReversed = searchParams.get('is_reversed') || ''
  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Dropdown states
  const [companies, setCompanies] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [statuses, setStatuses] = useState({})

  // Data List & Pagination
  const [dataList, setDataList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  // History modals
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const [selectedRecord, setSelectedRecord] = useState(null)

  // Creation modal
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Row delete states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [recordToDelete, setRecordToDelete] = useState(null)
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Sync company from URL
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId && urlCompanyId !== selectedCompany) {
      setSelectedCompany(urlCompanyId)
    }
  }, [searchParams, selectedCompany])

  // Sync state back to company param
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId !== selectedCompany) {
      if (selectedCompany) {
        patchUrl('company', selectedCompany)
      } else {
        patchUrl({}, ['company'])
      }
    }
  }, [selectedCompany, searchParams, patchUrl])

  // Fetch initial config
  useEffect(() => {
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils()
        setCompanies(utils?.companies || [])
        setStatuses(utils?.stock_adjustment_status || {})

        const current = searchParams.get('company')
        if (current && utils?.companies?.some((c) => String(c.id) === String(current))) {
          setSelectedCompany(current)
        } else if (utils?.companies?.length > 0) {
          setSelectedCompany(String(utils.companies[0].id))
        }
      } catch (err) {
        showToast(err.message || 'Failed to load initial configuration', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch warehouses dynamically once company is selected
  useEffect(() => {
    if (!selectedCompany) {
      setWarehouses([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils(selectedCompany)
        setWarehouses(utils?.warehouses || [])
      } catch (err) {
        showToast(err.message || 'Failed to load warehouses', 'danger')
      }
    })()
  }, [selectedCompany])

  // List fetch
  const fetchList = useCallback(async (companyId, pageNum, size, activeFilters) => {
    if (!companyId) {
      setDataList([])
      setPagination(EMPTY_PAGINATION)
      return
    }
    setTableLoading(true)
    try {
      const data = await stockAdjustmentApi.list(companyId, size, pageNum, activeFilters)
      setDataList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch stock adjustment records.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (warehouse) filters.warehouse = warehouse
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (isReversed) filters.is_reversed = isReversed
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, warehouse, dateFrom, dateTo, isReversed, searchTextFromUrl])

  useEffect(() => {
    if (!selectedCompany) return
    const debounce = setTimeout(() => {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])

  const handleFilterChange = useCallback((key, value) => {
    patchUrl({ [key]: value, page: '1' })
  }, [patchUrl])

  const handleClearFilters = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['status', 'warehouse', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
  }, [patchUrl])

  const handleCompanyChange = useCallback((value) => {
    setSelectedCompany(value)
    setSearchText('')
    patchUrl({ company: value }, ['status', 'warehouse', 'date_from', 'date_to', 'is_reversed', 'search', 'page'])
  }, [patchUrl])

  const handleRowClick = useCallback((row) => {
    if (!row || !row.id) return
    router.push(`/inventory-management/stock-adjustment/${row.id}?company=${selectedCompany}`)
  }, [router, selectedCompany])

  // Mapping options for dropdown components
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return
    setDeleteSubmitting(true)
    try {
      await stockAdjustmentApi.deleteAdjustment(recordToDelete.id)
      showToast('Stock Adjustment deleted successfully.', 'success')
      setShowDeleteConfirm(false)
      setRecordToDelete(null)
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete Stock Adjustment.', 'danger')
    } finally {
      setDeleteSubmitting(false)
    }
  }

  const { columns, actions, searchPlaceholder } = useStockAdjustmentTableConfig({
    can: { auditView: can.auditView, delete: can.delete },
    onView: handleRowClick,
    onHistory: (row) => {
      setSelectedRecord(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setRecordToDelete(row)
      setShowDeleteConfirm(true)
    },
  })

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
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Inventory" title="Stock Adjustment" message="Initializing module…" />
  }

  return (
    <PageAccessGuard featureName="stock-adjustment" requiredAction="view">
      <PageTitle title="Stock Adjustment" />

      <Row>
        <Col xl={12}>
          <div className="d-flex flex-column gap-3">
            <StockAdjustmentFilters
              filters={{ status, warehouse, date_from: dateFrom, date_to: dateTo, is_reversed: isReversed }}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              company={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              warehouseOptions={warehouseOptions}
              statusOptions={statusOptions}
              canCreate={can.create}
              onCreateClick={() => setShowCreateModal(true)}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={modelHistoryModal.show}
            />

            {!selectedCompany && (
              <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-1 small d-flex align-items-start">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
                <span>Select a company to view and manage its stock adjustments.</span>
              </div>
            )}

            <SmartTableSection
              data={dataList}
              columns={columns}
              actions={actions}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={selectedCompany}
              onRowClick={handleRowClick}
              emptyText="No Stock Adjustments Found."
              selectCompanyText="Select A Company To Load Stock Adjustments."
            />
          </div>
        </Col>
      </Row>

      {/* Model History Modal */}
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={stockAdjustmentApi.getModelHistory}
        modelName="Stock Adjustment"
      />

      {/* Row/Record History Modal */}
      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedRecord(null)
        }}
        fetchData={() => stockAdjustmentApi.getHistory(selectedRecord?.id)}
        modelName={`Stock Adjustment: ${selectedRecord?.adjustment_no || ''}`}
      />

      {/* Create Modal */}
      <StockAdjustmentCreateModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        companyId={selectedCompany}
      />

      {/* Delete Confirmation Modal */}
      <ActionConfirmModal
        show={showDeleteConfirm}
        onHide={() => {
          setShowDeleteConfirm(false)
          setRecordToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        variant="danger"
        message={`Are you sure you want to permanently delete stock adjustment "${recordToDelete?.adjustment_no || ''}"?`}
        submitting={deleteSubmitting}
      />
    </PageAccessGuard>
  )
}

export default StockAdjustmentPage
