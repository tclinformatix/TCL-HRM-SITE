'use client'

import useDashboardQuery from '@/hooks/useDashboardQuery'
import { useWidgetMap } from '../finance/useFinanceData'

export { useWidgetMap }

/**
 * Every Procurement query, declared once.
 *
 * The twin of `finance/useFinanceData.js`, and for the same reason: each band
 * still gets an INDEPENDENT result -- its own `status`, `error` and `refetch` --
 * so a slow price query cannot blank the pipeline tiles, while the insight panel
 * can read five payloads without the page asking for any of them twice.
 *
 * `service: 'erp'` is baked in and `enabled` requires a company: a purchase book
 * belongs to one company, and firing without one spends a round trip to be told
 * what the client already knows.
 */

/** widget key -> [endpoint fallback, refresh seconds]. The manifest wins over both. */
const ENDPOINTS = {
  'procurement.summary': ['/api/analytics/procurement/summary/', 600],
  'procurement.series': ['/api/analytics/procurement/series/', 600],
  'procurement.attention': ['/api/analytics/procurement/attention/', 300],
  'procurement.prices': ['/api/analytics/procurement/prices/', 900],
  'procurement.payables': ['/api/analytics/procurement/payables/', 600],
  'procurement.work': ['/api/analytics/procurement/work/', 300],
}

/**
 * Widgets that answer an as-at question and must NOT be sent the period.
 *
 * The attention list, the work queue and the payables ageing all read "now".
 * Sending them `date_from`/`date_to` would not narrow them, but it WOULD put the
 * period in their server cache key, so every change to the range control would
 * miss the cache and recompute an answer that cannot have changed.
 */
const AS_AT_WIDGETS = new Set([
  'procurement.attention',
  'procurement.payables',
  'procurement.work',
])

const withoutPeriod = ({ date_from: _from, date_to: _to, ...rest } = {}) => rest

export function useProcurementQuery(widgets, key, params, extra = {}) {
  const widget = widgets[key]
  const [fallback, defaultRefresh] = ENDPOINTS[key] || [null, 300]

  return useDashboardQuery({
    endpoint: widget?.endpoint || fallback,
    service: 'erp',
    params: AS_AT_WIDGETS.has(key) ? withoutPeriod(params) : params,
    enabled: Boolean(widget) && Boolean(params?.company_id),
    refreshSeconds: widget?.refresh_seconds || defaultRefresh,
    refreshOnFocus: true,
    ...extra,
  })
}

/**
 * The whole procurement bundle for one company.
 *
 * @param {object} widgets       from `useWidgetMap`
 * @param {object} params        wire vocabulary: `company_id`, `date_from`, `date_to`
 * @param {object} trendParams   the trend chart's own trailing window. A one-month
 *                               period is one bar, which is not a trend -- so the
 *                               series asks for N months ending where the period ends.
 */
export function useProcurementData(widgets, params, trendParams) {
  const summary = useProcurementQuery(widgets, 'procurement.summary', params)
  const series = useProcurementQuery(widgets, 'procurement.series', trendParams)
  const attention = useProcurementQuery(widgets, 'procurement.attention', params)
  const prices = useProcurementQuery(widgets, 'procurement.prices', params)
  const payables = useProcurementQuery(widgets, 'procurement.payables', params)
  const work = useProcurementQuery(widgets, 'procurement.work', params)

  return { summary, series, attention, prices, payables, work }
}

export default useProcurementData
