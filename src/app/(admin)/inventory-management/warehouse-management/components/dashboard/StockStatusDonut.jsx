'use client'

import { useMemo } from 'react'
import StatusDonut from '@/components/dashboard/StatusDonut'
import { STATUS_COLORS, STATUS_META, fmtMoney } from './dashboardHelpers'

/**
 * StockStatusDonut — value split across the quality buckets (Available /
 * Quarantine / Rejected), from the `by_status` array the dashboard endpoints
 * return.
 *
 * The chart itself is the shared StatusDonut; what stays here is the part that
 * is actually inventory's — the status vocabulary, its palette, and 3-decimal
 * money.
 */
const StockStatusDonut = ({ byStatus = [], title = 'Stock Value by Status', height = 270 }) => {
  const data = useMemo(
    () => (byStatus || []).map((row) => ({
      label: STATUS_META[row.stock_status]?.label || row.stock_status,
      value: row.value,
      color: STATUS_COLORS[row.stock_status],
    })),
    [byStatus],
  )

  return (
    <StatusDonut
      data={data}
      title={title}
      height={height}
      totalLabel="Total Value"
      valueFormatter={fmtMoney}
      emptyText="No stock on hand."
    />
  )
}

export default StockStatusDonut
