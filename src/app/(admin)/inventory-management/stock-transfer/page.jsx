'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams, useRouter } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import ModuleStateGuard from '@/components/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModuleFilters from '@/hooks/useModuleFilters'

import { stockTransferApi } from './utils/stockTransferApi'
import StockTransferFilters from './components/StockTransferFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useStockTransferTableConfig } from './hooks/useStockTransferTableConfig'
import StockTransferCreateModal from './components/StockTransferCreateModal'
import { toPositiveInt } from '@/utils/query'

const StockTransferPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('stock-transfer', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'
  ])

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')

  const {
    initLoading,
    companies,
    statuses,
    warehouses,
  } = useModuleUtils(
    stockTransferApi.getUtils,
    {
      companies: [],
      statuses: { default: {}, key: 'stock_transfer_status' },
      warehouses: { default: [], deps: [selectedCompany] },
    },
    { companyId: selectedCompany, setCompanyId: setSelectedCompany }
  )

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

  // Creation modal
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Stock Transfer',
    basePath: '/inventory-management/stock-transfer',
    selectedCompany,
    deleteApiFn: stockTransferApi.deleteTransfer,
    historyApiFn: stockTransferApi.getHistory,
    modelHistoryApiFn: stockTransferApi.getModelHistory,
    onDeleteSuccess: () => fetchList(selectedCompany, pageNo, pageSize, activeFilters),
  })










  useEffect(() => {
    if (selectedCompany) {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])





  // Mapping options for dropdown components
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)



  const { columns, actions, searchPlaceholder } = useStockTransferTableConfig({
    can: { auditView: can.auditView, delete: can.delete },
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <PageAccessGuard featureName="stock-transfer" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory"
        title="Stock Transfer"
        message="Initializing module…"
      >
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
              onOpenHistory={recordActions.modelHistoryModal.show}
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
              onRowClick={recordActions.handleView}
              emptyText="No Stock Transfers Found."
              selectCompanyText="Select A Company To Load Stock Transfers."
            />
          </div>
        </Col>
      </Row>

      {/* Reusable Action Modals (Delete / History / Model History) */}
      <ModuleActionModals recordActions={recordActions} />

      {/* Create Modal */}
      <StockTransferCreateModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        companyId={selectedCompany}
      />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default StockTransferPage
