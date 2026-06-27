'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useModal } from '@/hooks/useModalView'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useRecordActions from '@/hooks/useRecordActions'
import { toPositiveInt } from '@/utils/query'
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'
import StockAdjustmentFilters from './StockAdjustmentFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useStockAdjustmentTableConfig } from '../hooks/useStockAdjustmentTableConfig'
import StockAdjustmentCreateModal from './StockAdjustmentCreateModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const StockAdjustmentTab = ({ companyId, companyOptions = [], onCompanyChange, uiPermissions, showAlert }) => {
  const router = useRouter()
  const searchParams = useSearchParams()

  const selectedCompany = companyId
  const can = uiPermissions

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const {
    warehouses,
    statuses,
  } = useModuleUtils(stockAdjustmentApi.getUtils, {
    statuses: { default: {}, key: 'stock_adjustment_status', deps: [selectedCompany] },
    warehouses: { default: [], deps: [selectedCompany] },
  }, { skipMount: true })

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
    filterKeys: ['status', 'warehouse', 'date_from', 'date_to', 'is_reversed'],
  })

  // History modals
  const modelHistoryModal = useModal()

  // Creation modal
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Row actions using global hook
  const recordActions = useRecordActions(stockAdjustmentApi.deleteAdjustment, {
    onDeleteSuccess: () => fetchList(selectedCompany, pageNo, pageSize, activeFilters),
    successMessage: 'Stock Adjustment deleted successfully.',
    errorMessage: 'Failed to delete Stock Adjustment.',
  })



  useEffect(() => {
    if (selectedCompany) {
      fetchList(selectedCompany, pageNo, pageSize, activeFilters)
    }
  }, [selectedCompany, pageNo, pageSize, activeFilters, fetchList])



  const handleRowClick = useCallback((row) => {
    if (!row || !row.id) return
    router.push(`/inventory-management/stock-adjustment/${row.id}?company=${selectedCompany}`)
  }, [router, selectedCompany])

  // Mapping options for dropdown components
  const statusOptions = useOpt(statuses)
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)



  const { columns, actions, searchPlaceholder } = useStockAdjustmentTableConfig({
    can,
    onView: handleRowClick,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <div className="p-3">
      <div className="d-flex flex-column gap-3">
        <StockAdjustmentFilters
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

      {/* Model History Modal */}
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={stockAdjustmentApi.getModelHistory}
        modelName="Stock Adjustment"
      />

      {/* Row/Record History Modal */}
      <RecordHistoryModal
        show={recordActions.recordHistoryModal.open}
        onHide={recordActions.recordHistoryModal.hide}
        fetchData={() => stockAdjustmentApi.getHistory(recordActions.selectedRecord?.id)}
        modelName={`Stock Adjustment: ${recordActions.selectedRecord?.adjustment_no || ''}`}
      />

      {/* Create Modal */}
      <StockAdjustmentCreateModal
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
        message={`Are you sure you want to permanently delete stock adjustment "${recordActions.selectedRecord?.adjustment_no || ''}"?`}
        submitting={recordActions.deleteConfirmModal.submitting}
      />
    </div>
  )
}

export default StockAdjustmentTab
