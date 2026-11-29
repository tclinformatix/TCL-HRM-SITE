'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useState, useEffect, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModuleFilters from '@/hooks/useModuleFilters'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { showToast } from '@/utils/toast'

import { stockTransferApi } from './utils/stockTransferApi'
import StockTransferFilters from './components/StockTransferFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useStockTransferTableConfig } from './hooks/useStockTransferTableConfig'
import StockTransferCreateModal from './components/StockTransferCreateModal'

const StockTransferPage = () => {
  const searchParams = useSearchParams()

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('stock-transfer', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse', 'export'
  ])

  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')

  const {
    initLoading,
    companies,
    statuses,
  } = useModuleUtils(
    stockTransferApi.getUtils,
    {
      companies: [],
      statuses: { default: {}, key: 'stock_transfer_status' },
    },
    { companyId: selectedCompany, setCompanyId: setSelectedCompany, useParamsObject: true }
  )

  const warehouseField = useUtilsOptions(stockTransferApi.getUtils, 'warehouses', {
    params: { company_id: selectedCompany },
    enabled: !!selectedCompany,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })

  // Filters and URL state using global hook
  const {
    pageNo,
    pageSize,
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

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(stockTransferApi.list, {
    errorMessage: 'Failed to fetch stock transfer records.',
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

  // Open the receipt PDF in a new tab, via the same proxy the details page uses
  // so the tab has a real URL and the download keeps the backend's filename.
  const [exportingId, setExportingId] = useState(null)
  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return
    setExportingId(row.id)
    try {
      openPdfPreview({ source: stockTransferApi.pdfPreviewSource, id: row.id })
      showToast('Stock transfer note opened in a new tab.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export the stock transfer note to PDF.', 'danger')
    } finally {
      setExportingId(null)
    }
  }, [])










  useEffect(() => {
    if (selectedCompany) {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])





  // Mapping options for dropdown components
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(statuses)
  const warehouseOptions = warehouseField.options



  const { columns, actions, searchPlaceholder } = useStockTransferTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
    onExportPdf: handleExportPdf,
    canExport: can.export,
    exportingId,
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
              warehouseDropdown={warehouseField.dropdownProps}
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
              can={can}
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
