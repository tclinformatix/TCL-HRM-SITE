'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { toPositiveInt } from '@/utils/query'
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'
import StockAdjustmentFilters from './StockAdjustmentFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useStockAdjustmentTableConfig } from '../hooks/useStockAdjustmentTableConfig'
import StockAdjustmentCreateModal from './StockAdjustmentCreateModal'

const StockAdjustmentTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert }) => {
  const router = useRouter()
  const searchParams = useSearchParams()

  const selectedCompany = companyId
  const can = uiPermissions

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const {
    statuses,
    reasons,
  } = useModuleUtils(stockAdjustmentApi.getUtils, {
    statuses: { default: {}, key: 'stock_adjustment_status', deps: ['static'] },
    reasons: { default: {}, key: 'stock_adjustment_reason', deps: ['static'] },
  }, { skipMount: true, useParamsObject: true })

  const warehouseField = useUtilsOptions(stockAdjustmentApi.getUtils, 'warehouses', {
    params: { company_id: selectedCompany },
    enabled: !!selectedCompany,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading: tableLoading,
    fetchList,
  } = useFetchList(stockAdjustmentApi.list, {
    errorMessage: 'Failed to fetch stock adjustment records.',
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
    setSelectedCompany: onCompanyChange,
    filterKeys: ['status', 'warehouse', 'reason_code', 'date_from', 'date_to', 'is_reversed'],
  })

  // Creation modal
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Stock Adjustment',
    basePath: '/inventory-management/stock-adjustment',
    selectedCompany,
    deleteApiFn: stockAdjustmentApi.deleteAdjustment,
    historyApiFn: stockAdjustmentApi.getHistory,
    modelHistoryApiFn: stockAdjustmentApi.getModelHistory,
    onDeleteSuccess: () => fetchList(selectedCompany, pageNo, pageSize, activeFilters),
  })

  // Open the receipt PDF in a new tab, via the same proxy the details page uses
  // so the tab has a real URL and the download keeps the backend's filename.
  const [exportingId, setExportingId] = useState(null)
  const handleExportPdf = useCallback((row) => {
    if (!row?.id) return
    setExportingId(row.id)
    try {
      openPdfPreview({ source: stockAdjustmentApi.pdfPreviewSource, id: row.id })
      showAlert('Stock adjustment receipt opened in a new tab.', 'success')
    } catch (err) {
      showAlert(err.message || 'Failed to export the stock adjustment receipt to PDF.', 'danger')
    } finally {
      setExportingId(null)
    }
  }, [showAlert])



  useEffect(() => {
    if (selectedCompany) {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])





  // Mapping options for dropdown components
  const statusOptions = useOpt(statuses)
  const reasonOptions = useOpt(reasons)
  const warehouseOptions = warehouseField.options



  const { columns, actions, searchPlaceholder } = useStockAdjustmentTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
    onExportPdf: handleExportPdf,
    exportingId,
  })

  return (
    <div>
      <div className="d-flex flex-column gap-3">
        <StockAdjustmentFilters
          filters={activeFilters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          company={selectedCompany}
          companyOptions={companyOptions}
          onCompanyChange={handleCompanyChange}
          warehouseOptions={warehouseOptions}
          warehouseDropdown={warehouseField.dropdownProps}
          statusOptions={statusOptions}
          reasonOptions={reasonOptions}
          canCreate={can.canCreate}
          onCreateClick={() => setShowCreateModal(true)}
          canAuditViewModel={can.canAuditViewModel}
          onOpenHistory={recordActions.modelHistoryModal.show}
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
          onRowClick={recordActions.handleView}
          emptyText="No Stock Adjustments Found."
          selectCompanyText="Select A Company To Load Stock Adjustments."
        />
      </div>

      {/* Reusable Action Modals (Delete / History / Model History) */}
      <ModuleActionModals recordActions={recordActions} />

      {/* Create Modal */}
      <StockAdjustmentCreateModal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        companyId={selectedCompany}
      />
    </div>
  )
}

export default StockAdjustmentTab
