'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { stockManagementApi } from '../utils/stock-managementApi'
import StockBalanceFilters from './StockBalanceFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useStockBalanceTableConfig } from '../hooks/useStockBalanceTableConfig'

const StockBalanceTab = ({ companyId, companyOptions = [], onCompanyChange, showAlert, onItemSelect }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId

  // URL States
  const item = searchParams.get('item') || ''
  const warehouse = searchParams.get('warehouse') || ''
  const stockStatus = searchParams.get('stock_status') || 'AVAILABLE' // default to AVAILABLE as requested in guide
  const hasStock = searchParams.get('has_stock') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])

  // Data States
  const [balanceList, setBalanceList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  // Filter Option States
  const [statuses, setStatuses] = useState({})
  const [warehouses, setWarehouses] = useState([])
  const [items, setItems] = useState([])

  const fetchBalanceList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await stockManagementApi.fetchBalance(companyId, size, pageNum, filters)
      setBalanceList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      showAlert(err.message || 'Failed to fetch Stock Balance records.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [showAlert])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setStatuses({})
      setWarehouses([])
      setItems([])
      return
    }

    try {
      const utils = await stockManagementApi.getBalanceUtils(companyId)
      setStatuses(utils?.stock_statuses || {})
      setWarehouses(Array.isArray(utils?.warehouses) ? utils.warehouses : [])
      setItems(Array.isArray(utils?.items) ? utils.items : [])
    } catch (err) {
      showAlert(err.message || 'Failed to load stock balance options.', 'danger')
    }
  }, [showAlert])

  // Load dropdown options when companyId changes
  useEffect(() => {
    if (company) {
      loadOptions(company)
    }
  }, [company, loadOptions])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (item) filters.item = item
    if (warehouse) filters.warehouse = warehouse
    if (stockStatus) filters.stock_status = stockStatus
    if (hasStock) filters.has_stock = hasStock
    return filters
  }, [item, warehouse, stockStatus, hasStock])

  // Fetch data list when parameters change
  useEffect(() => {
    if (!company) return
    fetchBalanceList(company, page, pageSize, activeFilters)
  }, [company, page, pageSize, activeFilters, fetchBalanceList])

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl]
  )

  const handleResetFilter = useCallback(() => {
    patchUrl({}, ['item', 'warehouse', 'stock_status', 'has_stock', 'page'])
  }, [patchUrl])

  const statusOptions = useMemo(() => {
    return Object.entries(statuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [statuses])

  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const itemOptions = useOpt(items, 'id', (i) => i.sku ? `${i.sku} - ${i.name}` : i.name)

  const { columns, actions, searchPlaceholder } = useStockBalanceTableConfig()

  return (
    <div className="p-3">
      <StockBalanceFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={onCompanyChange}
        warehouseOptions={warehouseOptions}
        itemOptions={itemOptions}
        statusOptions={statusOptions}
        filters={{
          item,
          warehouse,
          stock_status: stockStatus,
          has_stock: hasStock,
        }}
        onFilterChange={handleFilterChange}
        onClearFilters={handleResetFilter}
      />

      <SmartTableSection
        data={balanceList}
        columns={columns}
        actions={actions}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={company}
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
