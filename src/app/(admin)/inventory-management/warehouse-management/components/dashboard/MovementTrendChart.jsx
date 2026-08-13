'use client'

import { useMemo } from 'react'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtCompact, fmtMoney } from './dashboardHelpers'

/**
 * MovementTrendChart — monthly inbound vs outbound from the `movement_trend`
 * series. Inbound (receipts, returns, adjustments-in) in green, outbound
 * (issues, transfers-out, adjustments-out) in red.
 *
 * The chart is the shared TrendChart; what stays here is inventory's mapping
 * from the movement payload and its qty-vs-value metric switch.
 */
const MovementTrendChart = ({ trend = [], title = 'Stock Movement Trend', metric = 'value', height = 270 }) => {
  const { categories, series } = useMemo(() => {
    const rows = trend || []
    const inKey = metric === 'qty' ? 'in_qty' : 'in_value'
    const outKey = metric === 'qty' ? 'out_qty' : 'out_value'
    return {
      categories: rows.map((row) => row.month),
      series: [
        { name: 'Inbound', color: '#10b981', data: rows.map((row) => row[inKey] || 0) },
        { name: 'Outbound', color: '#ef4444', data: rows.map((row) => row[outKey] || 0) },
      ],
    }
  }, [trend, metric])

  return (
    <TrendChart
      title={title}
      categories={categories}
      series={series}
      height={height}
      valueFormatter={metric === 'qty' ? fmtCompact : fmtMoney}
      emptyText="No movements in the trailing period."
    />
  )
}

export default MovementTrendChart
