'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useEffect, useMemo } from 'react'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import { stockManagementApi } from '../utils/stock-managementApi'
import StockLedgerFilters from './StockLedgerFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useStockLedgerTableConfig } from '../hooks/useStockLedgerTableConfig'

const StockLedgerTab = ({ companyId, companyOptions = [], onCompanyChange, onItemSelect }) => {
  // Utility options using declaratively configured hook
  const {
    statuses,
    movementTypes,
  } = useModuleUtils(stockManagementApi.getLedgerUtils, {
    statuses: { default: {}, key: 'stock_statuses', deps: ['static'] },
    movementTypes: { default: {}, key: 'movement_types', deps: ['static'] },
  }, {
    skipMount: true,
    useParamsObject: true,
    companyId,
    setCompanyId: onCompanyChange,
    errorMessage: 'Failed to load stock ledger options.',
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList: ledgerList,
    pagination,
    loading: tableLoading,
    fetchList,
  } = useFetchList(stockManagementApi.fetchLedger, {
    errorMessage: 'Failed to fetch stock ledger records.',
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
    selectedCompany: companyId,
    setSelectedCompany: onCompanyChange,
    filterKeys: [
      'item',
      'warehouse',
      'movement_type',
      'stock_status',
      'date_from',
      'date_to',
      'grn',
      'is_reversal',
    ],
  })

  // Fetch data list when parameters/filters change
  useEffect(() => {
    if (companyId) {
      fetchList(companyId, pageNo, pageSize, activeFilters)
    }
  }, [companyId, pageNo, pageSize, activeFilters, fetchList])

  // Mapping options for dropdown components
  const statusOptions = useOpt(statuses)
  const movementTypeOptions = useOpt(movementTypes)
  const warehouseField = useUtilsOptions(stockManagementApi.getLedgerUtils, 'warehouses', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: (w) => w.code ? `${w.code} - ${w.name}` : w.name,
  })
  const warehouseOptions = warehouseField.options
  const itemField = useUtilsOptions(stockManagementApi.getLedgerUtils, 'items', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: (i) => i.sku ? `${i.sku} - ${i.name}` : i.name,
    searchParam: 'item_search',
  })
  const itemOptions = itemField.options
  const grnField = useUtilsOptions(stockManagementApi.getLedgerUtils, 'grns', {
    params: { company_id: companyId },
    enabled: !!companyId,
    labelKey: 'grn_no',
  })
  const grnOptions = grnField.options

  const { columns, actions, searchPlaceholder } = useStockLedgerTableConfig()

  return (
    <div className="px-3 pt-2 pb-3">
      <StockLedgerFilters
        companyOptions={companyOptions}
        company={companyId}
        onCompanyChange={handleCompanyChange}
        warehouseOptions={warehouseOptions}
        warehouseDropdown={warehouseField.dropdownProps}
        itemOptions={itemOptions}
        itemDropdown={itemField.dropdownProps}
        statusOptions={statusOptions}
        movementTypeOptions={movementTypeOptions}
        grnOptions={grnOptions}
        grnDropdown={grnField.dropdownProps}
        filters={activeFilters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
      />

      <SmartTableSection
        data={ledgerList}
        columns={columns}
        actions={actions}
        searchPlaceholder={searchPlaceholder}
        searchText={searchText}
        onSearchChange={setSearchText}
        pagination={pagination}
        tableLoading={tableLoading}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={companyId}
        onRowClick={(row) => {
          if (onItemSelect) {
            onItemSelect(row.item)
          }
        }}
        emptyText="No stock ledger entries found."
        selectCompanyText="Select a company to load inventory stock ledger history."
      />
    </div>
  )
}

export default StockLedgerTab
