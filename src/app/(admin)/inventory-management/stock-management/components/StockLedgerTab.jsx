'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { stockManagementApi } from '../utils/stock-managementApi'
import StockLedgerFilters from './StockLedgerFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useStockLedgerTableConfig } from '../hooks/useStockLedgerTableConfig'

const StockLedgerTab = ({ companyId, companyOptions = [], onCompanyChange, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId

  // URL States
  const item = searchParams.get('item') || ''
  const warehouse = searchParams.get('warehouse') || ''
  const movementType = searchParams.get('movement_type') || ''
  const stockStatus = searchParams.get('stock_status') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const grn = searchParams.get('grn') || ''
  const isReversal = searchParams.get('is_reversal') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])

  // Data States
  const [ledgerList, setLedgerList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  // Filter Options States
  const [statuses, setStatuses] = useState({})
  const [movementTypes, setMovementTypes] = useState({})
  const [warehouses, setWarehouses] = useState([])
  const [items, setItems] = useState([])
  const [grns, setGrns] = useState([])

  const fetchLedgerList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await stockManagementApi.fetchLedger(companyId, size, pageNum, filters)
      setLedgerList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      showAlert(err.message || 'Failed to fetch Stock Ledger records.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [showAlert])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setStatuses({})
      setMovementTypes({})
      setWarehouses([])
      setItems([])
      setGrns([])
      return
    }

    try {
      const utils = await stockManagementApi.getLedgerUtils(companyId)
      setStatuses(utils?.stock_statuses || {})
      setMovementTypes(utils?.movement_types || {})
      setWarehouses(Array.isArray(utils?.warehouses) ? utils.warehouses : [])
      setItems(Array.isArray(utils?.items) ? utils.items : [])
      setGrns(Array.isArray(utils?.grns) ? utils.grns : [])
    } catch (err) {
      showAlert(err.message || 'Failed to load stock ledger options.', 'danger')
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
    if (movementType) filters.movement_type = movementType
    if (stockStatus) filters.stock_status = stockStatus
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (grn) filters.grn = grn
    if (isReversal) filters.is_reversal = isReversal
    return filters
  }, [item, warehouse, movementType, stockStatus, dateFrom, dateTo, grn, isReversal])

  // Fetch data list when parameters change
  useEffect(() => {
    if (!company) return
    fetchLedgerList(company, page, pageSize, activeFilters)
  }, [company, page, pageSize, activeFilters, fetchLedgerList])

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl]
  )

  const handleResetFilter = useCallback(() => {
    patchUrl({}, ['item', 'warehouse', 'movement_type', 'stock_status', 'date_from', 'date_to', 'grn', 'is_reversal', 'page'])
  }, [patchUrl])

  const statusOptions = useMemo(() => {
    return Object.entries(statuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [statuses])

  const movementTypeOptions = useMemo(() => {
    return Object.entries(movementTypes || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [movementTypes])

  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const itemOptions = useOpt(items, 'id', (i) => i.sku ? `${i.sku} - ${i.name}` : i.name)
  const grnOptions = useOpt(grns, 'id', 'grn_no')

  const { columns, actions, searchPlaceholder } = useStockLedgerTableConfig()

  return (
    <div className="p-3">
      <StockLedgerFilters
        companyOptions={companyOptions}
        company={company}
        onCompanyChange={onCompanyChange}
        warehouseOptions={warehouseOptions}
        itemOptions={itemOptions}
        statusOptions={statusOptions}
        movementTypeOptions={movementTypeOptions}
        grnOptions={grnOptions}
        filters={{
          item,
          warehouse,
          movement_type: movementType,
          stock_status: stockStatus,
          date_from: dateFrom,
          date_to: dateTo,
          grn,
          is_reversal: isReversal,
        }}
        onFilterChange={handleFilterChange}
        onClearFilters={handleResetFilter}
      />

      <SmartTableSection
        data={ledgerList}
        columns={columns}
        actions={actions}
        searchPlaceholder={searchPlaceholder}
        pagination={pagination}
        tableLoading={tableLoading}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={company}
        emptyText="No stock ledger entries found."
        selectCompanyText="Select a company to load inventory stock ledger history."
      />
    </div>
  )
}

export default StockLedgerTab
