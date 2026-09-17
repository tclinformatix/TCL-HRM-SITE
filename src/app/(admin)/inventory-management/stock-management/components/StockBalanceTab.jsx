'use client'

import { useEffect, useMemo } from 'react'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import { stockManagementApi } from '../utils/stock-managementApi'
import StockBalanceFilters from './StockBalanceFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useStockBalanceTableConfig } from '../hooks/useStockBalanceTableConfig'

const StockBalanceTab = ({ companyId, companyOptions = [], onCompanyChange, onItemSelect }) => {
  // Utility options using declaratively configured hook
  const {
    statuses,
    warehouses,
    items,
  } = useModuleUtils(stockManagementApi.getBalanceUtils, {
    statuses: { default: {}, key: 'stock_statuses', deps: [companyId] },
    warehouses: { default: [], deps: [companyId] },
    items: { default: [], deps: [companyId] },
  }, {
    skipMount: true,
    companyId,
    setCompanyId: onCompanyChange,
    errorMessage: 'Failed to load stock balance options.',
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList: balanceList,
    pagination,
    loading: tableLoading,
    fetchList,
  } = useFetchList(stockManagementApi.fetchBalance, {
    errorMessage: 'Failed to fetch stock balance records.',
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
    filterKeys: ['item', 'warehouse', 'stock_status', 'has_stock'],
  })

  // Merge active filters with default stock status filter
  const filters = useMemo(() => ({
    ...activeFilters,
    stock_status: activeFilters.stock_status || 'AVAILABLE',
  }), [activeFilters])

  // Fetch data list when parameters/filters change
  useEffect(() => {
    if (companyId) {
      fetchList(companyId, pageNo, pageSize, filters)
    }
  }, [companyId, pageNo, pageSize, filters, fetchList])

  // Mapping options for dropdown components
  const statusOptions = useOpt(statuses)
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const itemOptions = useOpt(items, 'id', (i) => i.sku ? `${i.sku} - ${i.name}` : i.name)

  const { columns, actions, searchPlaceholder } = useStockBalanceTableConfig()

  return (
    <div className="px-3 pt-2 pb-3">
      <StockBalanceFilters
        companyOptions={companyOptions}
        company={companyId}
        onCompanyChange={handleCompanyChange}
        warehouseOptions={warehouseOptions}
        itemOptions={itemOptions}
        statusOptions={statusOptions}
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
      />

      <SmartTableSection
        data={balanceList}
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
        emptyText="No stock balances found."
        selectCompanyText="Select a company to load warehouse stock balances."
      />
    </div>
  )
}

export default StockBalanceTab

