'use client'

import useDashboardQuery from '@/hooks/useDashboardQuery'
import { useWidgetMap } from '../finance/useFinanceData'

export { useWidgetMap }

/**
 * Every Inventory query, declared once.
 *
 * The twin of `procurement/useProcurementData.js`: each band gets an
 * INDEPENDENT result -- its own `status`, `error` and `refetch` -- so a slow
 * ledger aggregate cannot blank the position tiles, while the insight panel can
 * read every payload without the page asking for any of them twice.
 *
 * `service: 'erp'` is baked in and `enabled` requires the widget AND a company:
 * a query the manifest did not name is a figure the caller may not see, and it
 * is never fired.
 */

/** widget key -> [endpoint fallback, refresh seconds]. The manifest wins over both. */
const ENDPOINTS = {
  'inventory.summary': ['/api/analytics/inventory/summary/', 300],
  'inventory.flow': ['/api/analytics/inventory/flow/', 600],
  'inventory.series': ['/api/analytics/inventory/series/', 600],
  'inventory.inbound': ['/api/analytics/inventory/inbound/', 300],
  'inventory.attention': ['/api/analytics/inventory/attention/', 300],
  'inventory.work': ['/api/analytics/inventory/work/', 300],
  'inventory.aging': ['/api/inventory-management/stock/analytics/aging/', 600],
  'inventory.abc': ['/api/inventory-management/stock/analytics/abc/', 900],
}

/**
 * Widgets that answer an as-at question and must NOT be sent the period.
 * Sending it would not narrow them, but it WOULD put the period in their server
 * cache key, so every range change would recompute an answer that cannot have
 * changed.
 */
const AS_AT_WIDGETS = new Set([
  'inventory.summary', 'inventory.attention', 'inventory.work', 'inventory.aging',
])

/** A purchase order names no warehouse; the inbound endpoint reads none. */
const NO_WAREHOUSE_WIDGETS = new Set(['inventory.inbound'])

const shape = (key, params = {}) => {
  const { date_from: from, date_to: to, warehouse, ...rest } = params
  return {
    ...rest,
    ...(AS_AT_WIDGETS.has(key) ? {} : { date_from: from, date_to: to }),
    ...(NO_WAREHOUSE_WIDGETS.has(key) ? {} : { warehouse }),
  }
}

export function useInventoryQuery(widgets, key, params, extra = {}) {
  const widget = widgets[key]
  const [fallback, defaultRefresh] = ENDPOINTS[key] || [null, 300]

  return useDashboardQuery({
    endpoint: widget?.endpoint || fallback,
    service: 'erp',
    params: shape(key, params),
    enabled: Boolean(widget) && Boolean(params?.company_id),
    refreshSeconds: widget?.refresh_seconds || defaultRefresh,
    refreshOnFocus: true,
    ...extra,
  })
}

/**
 * The whole inventory bundle for one company.
 *
 * @param {object} widgets       from `useWidgetMap`
 * @param {object} params        wire vocabulary: `company_id`, `warehouse`, `date_from`, `date_to`
 * @param {object} trendParams   the trend chart's own trailing window
 * @param {object} abcParams     ABC's window -- the page period
 */
export function useInventoryData(widgets, params, trendParams) {
  const summary = useInventoryQuery(widgets, 'inventory.summary', params)
  const flow = useInventoryQuery(widgets, 'inventory.flow', params)
  const series = useInventoryQuery(widgets, 'inventory.series', trendParams)
  const inbound = useInventoryQuery(widgets, 'inventory.inbound', params)
  const attention = useInventoryQuery(widgets, 'inventory.attention', params)
  const work = useInventoryQuery(widgets, 'inventory.work', params)
  const aging = useInventoryQuery(widgets, 'inventory.aging', params)
  const abc = useInventoryQuery(widgets, 'inventory.abc', params)

  return { summary, flow, series, inbound, attention, work, aging, abc }
}

export default useInventoryData
