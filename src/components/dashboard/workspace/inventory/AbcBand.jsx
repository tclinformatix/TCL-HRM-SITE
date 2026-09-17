'use client'

import { useMemo } from 'react'
import RateBar from '@/components/dashboard/RateBar'
import { fmtCompact, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './inventoryAnalytics'
import { reportLink } from './inventoryLinks'

const CLASS_COLORS = { A: '#6366f1', B: '#06b6d4', C: '#94a3b8' }
const CLASS_HINTS = { A: 'top 80% of value', B: 'next 15%', C: 'last 5%' }

/**
 * ABC by consumption value over the period, as one strip: how much of what
 * left the warehouse was the few items that matter most. Every segment opens
 * the ABC report behind it.
 */
const AbcBand = ({ query, widget, exportFilters, companyId }) => {
  const { value: data } = useLastGood(query.data)

  const segments = useMemo(() => {
    const totals = (data?.items || []).reduce((out, row) => {
      const key = row.abc_class || 'C'
      out[key] = (out[key] || 0) + (amount(row.consumption_value) || 0)
      return out
    }, {})
    const counts = (data?.items || []).reduce((out, row) => {
      out[row.abc_class] = (out[row.abc_class] || 0) + 1
      return out
    }, {})
    return ['A', 'B', 'C'].map((key) => ({
      key,
      label: `Class ${key} · ${counts[key] || 0} items, ${CLASS_HINTS[key]}`,
      value: totals[key] || 0,
      color: CLASS_COLORS[key],
      href: reportLink(companyId, 'abc-analysis'),
    }))
  }, [data, companyId])

  return (
    <WidgetBoundary status={query.status} error={query.error} minHeight={180} onRetry={query.refetch}>
      <RateBar
        segments={segments}
        title="Consumption ABC"
        icon="solar:ranking-broken"
        totalLabel="Consumed"
        valueFormatter={fmtCompact}
        emptyText="Nothing was consumed in this period."
        headerRight={<WidgetExports widget={widget} filters={exportFilters} />}
      />
    </WidgetBoundary>
  )
}

export default AbcBand
