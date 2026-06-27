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
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useRecordActions from '@/hooks/useRecordActions'
import useModuleFilters from '@/hooks/useModuleFilters'
import { toPositiveInt } from '@/utils/query'
import { showToast } from '@/utils/toast'

import { stockTransferApi } from './utils/stockTransferApi'
import StockTransferFilters from './components/StockTransferFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useStockTransferTableConfig } from './hooks/useStockTransferTableConfig'
import StockTransferCreateModal from './components/StockTransferCreateModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const StockTransferPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Permission settings
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'stock-transfer': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'],
  })

  const can = useMemo(() => ({
    view: hasPermission('stock-transfer', 'view'),
    create: hasPermission('stock-transfer', 'create'),
    update: hasPermission('stock-transfer', 'update'),
    delete: hasPermission('stock-transfer', 'delete'),
    auditView: hasPermission('stock-transfer', 'audit-view'),
    auditViewModel: hasPermission('stock-transfer', 'audit-view-model'),
  }), [hasPermission])

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const {
    initLoading,
    selectedCompany,
    setSelectedCompany,
    companies,
    statuses,
    warehouses,
  } = useModuleUtils(stockTransferApi.getUtils, {
    companies: [],
    statuses: { default: {}, key: 'stock_transfer_status' },
    warehouses: { default: [], deps: [selectedCompany] },
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading: tableLoading,
    apiError,
    fetchList,
  } = useFetchList(stockTransferApi.list, {
    errorMessage: 'Failed to fetch stock transfer records.',
  })

  // Filters and URL state using global hook
  const {
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany,
    setSelectedCompany,
    filterKeys: ['status', 'source_warehouse', 'destination_warehouse', 'date_from', 'date_to', 'is_reversed'],
  })

  // History modals
  const modelHistoryModal = useModal()

  // Creation modal
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions(stockTransferApi.deleteTransfer, {
    onDeleteSuccess: () => fetchList(selectedCompany, pageNo, pageSize, activeFilters),
    successMessage: 'Stock Transfer deleted successfully.',
    errorMessage: 'Failed to delete Stock Transfer.',
  })










  useEffect(() => {
    if (selectedCompany) {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])



  const handleRowClick = useCallback((row) => {
    if (!row || !row.id) return
    router.push(`/inventory-management/stock-transfer/${row.id}?company=${selectedCompany}`)
  }, [router, selectedCompany])

  // Mapping options for dropdown components
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)



  const { columns, actions, searchPlaceholder } = useStockTransferTableConfig({
    can: { auditView: can.auditView, delete: can.delete },
    onView: handleRowClick,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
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
    return <LoadingComponent subName="Inventory" title="Stock Transfer" message="Initializing module…" />
  }

  return (
    <PageAccessGuard featureName="stock-transfer" requiredAction="view">
      <PageTitle title="Stock Transfer" />

      <Row>
        <Col xl={12}>
          <div className="d-flex flex-column gap-3">
            <StockTransferFilters
              filters={activeFilters}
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
              emptyText="No Stock Transfers Found."
              selectCompanyText="Select A Company To Load Stock Transfers."
            />
          </div>
        </Col>
      </Row>

      {/* Model History Modal */}
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={stockTransferApi.getModelHistory}
        modelName="Stock Transfer"
      />

      {/* Row/Record History Modal */}
      <RecordHistoryModal
        show={recordActions.recordHistoryModal.open}
        onHide={recordActions.recordHistoryModal.hide}
        fetchData={() => stockTransferApi.getHistory(recordActions.selectedRecord?.id)}
        modelName={`Stock Transfer: ${recordActions.selectedRecord?.transfer_no || ''}`}
      />

      {/* Create Modal */}
      <StockTransferCreateModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        companyId={selectedCompany}
      />

      {/* Delete Confirmation Modal */}
      <ActionConfirmModal
        show={recordActions.deleteConfirmModal.open}
        onHide={recordActions.deleteConfirmModal.hide}
        onConfirm={recordActions.deleteConfirmModal.confirm}
        actionName="Delete"
        variant="danger"
        message={`Are you sure you want to permanently delete stock transfer "${recordActions.selectedRecord?.transfer_no || ''}"?`}
        submitting={recordActions.deleteConfirmModal.submitting}
      />
    </PageAccessGuard>
  )
}

export default StockTransferPage
