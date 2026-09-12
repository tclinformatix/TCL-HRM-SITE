'use client'

import { useMemo } from 'react'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import { previousRange } from '@/components/dashboard/comparison'

/**
 * Every Finance & Accounting query, declared once.
 *
 * The twin of `hr/useHRData.js`, and the same argument applies: the bands still
 * get INDEPENDENT results -- each slice carries its own `status`, `error` and
 * `refetch`, so a slow alerts query cannot blank the position tiles beside it.
 * What is shared is the *declaration*, so the insight layer can read four
 * payloads at once without the page asking for any of them twice.
 *
 * Two differences from the HR version, both because this tab is served by the
 * other host:
 *
 * **`service: 'erp'` is baked in.** Every finance widget is ERP-served, so
 * making each caller remember it is a bug waiting to happen -- and one that
 * fails confusingly, because the HRM base URL answers with a 404 rather than a
 * connection error.
 *
 * **`enabled` also requires a company.** A chart of accounts belongs to one
 * company, and the endpoint now says so with `needs_company` rather than
 * consolidating unrelated ledgers. Firing the request anyway would spend a
 * round trip to be told what the client already knows.
 */

/** widget key -> [endpoint fallback, refresh seconds]. Manifest wins over both. */
const ENDPOINTS = {
  'finance.summary': ['/api/analytics/finance/summary/', 600],
  'finance.series': ['/api/analytics/finance/series/', 600],
  'finance.alerts': ['/api/analytics/finance/alerts/', 120],
  'finance.cash_position': ['/api/analytics/finance/cash-position/', 300],
  'finance.cash_forecast': ['/api/analytics/finance/cash-forecast/', 600],
  'finance.cashflow': ['/api/analytics/finance/cashflow/', 900],
  'finance.cashflow_series': ['/api/analytics/finance/cashflow-series/', 900],
  'finance.margins': ['/api/analytics/finance/margins/', 600],
  'finance.ap_ageing': ['/api/analytics/finance/ap-ageing/', 600],
  'finance.ar_by_party': ['/api/analytics/finance/ar-by-party/', 600],
  'finance.budget_variance': ['/api/analytics/finance/budget-variance/', 900],
}

/**
 * Widgets that answer an as-at question and must NOT be sent the period.
 *
 * The cash position is a balance today; the forecast carries its own `as_of`
 * and horizon from when it was generated. Sending them `date_from`/`date_to`
 * would not narrow them -- the providers ignore both -- but it WOULD put the
 * period in their cache key, so every change to the period control would miss
 * the cache and recompute an answer that cannot have changed.
 */
const AS_AT_WIDGETS = new Set([
  'finance.cash_position',
  'finance.cash_forecast',
  // Payables age from a document date against `as_of`; receivables are a
  // control-account balance; budget variance is materialised at its own
  // `as_of_date` by the budget engine. None of the three reads the period, and
  // all three declare `filters=(COMPANY,)` in the manifest.
  'finance.ap_ageing',
  'finance.ar_by_party',
  'finance.budget_variance',
])

const withoutPeriod = (params) => {
  const { date_from: _from, date_to: _to, granularity: _granularity, ...rest } = params || {}
  return rest
}

/** `tab.widgets` as a lookup, which is how every band asks "am I permitted". */
export function useWidgetMap(tab) {
  return useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )
}

export function useWidgetQuery(widgets, key, params, extra = {}) {
  const widget = widgets[key]
  const [fallback, defaultRefresh] = ENDPOINTS[key] || [null, 300]
  const sent = AS_AT_WIDGETS.has(key) ? withoutPeriod(params) : params

  return useDashboardQuery({
    endpoint: widget?.endpoint || fallback,
    service: 'erp',
    params: sent,
    enabled: Boolean(widget) && Boolean(params?.company_id),
    refreshSeconds: widget?.refresh_seconds || defaultRefresh,
    refreshOnFocus: true,
    ...extra,
  })
}

/**
 * The whole finance bundle for one company and window.
 *
 * @param {object} widgets  from `useWidgetMap`
 * @param {object} params   already in the WIRE vocabulary (`company_id`,
 *                          `date_from`, `date_to`, `granularity`) -- the tab
 *                          translates once, because the ERP company id is a
 *                          UUID the shell does not know.
 */
export function useFinanceData(widgets, params) {
  const summary = useWidgetQuery(widgets, 'finance.summary', params)
  const series = useWidgetQuery(widgets, 'finance.series', params)
  const alerts = useWidgetQuery(widgets, 'finance.alerts', params)
  const cashPosition = useWidgetQuery(widgets, 'finance.cash_position', params)
  const cashForecast = useWidgetQuery(widgets, 'finance.cash_forecast', params)
  const cashflow = useWidgetQuery(widgets, 'finance.cashflow', params)
  const cashflowSeries = useWidgetQuery(widgets, 'finance.cashflow_series', params)
  const margins = useWidgetQuery(widgets, 'finance.margins', params)
  const apAgeing = useWidgetQuery(widgets, 'finance.ap_ageing', params)
  const arByParty = useWidgetQuery(widgets, 'finance.ar_by_party', params)
  const budget = useWidgetQuery(widgets, 'finance.budget_variance', params)

  return {
    summary,
    series,
    alerts,
    cashPosition,
    cashForecast,
    cashflow,
    cashflowSeries,
    margins,
    apAgeing,
    arByParty,
    budget,
  }
}

/**
 * The same window one period earlier, for the deltas on the KPI rail.
 *
 * One extra request rather than a backend change for the position figures --
 * `finance.summary` already answers for any window, so asking it for the
 * previous one is a parameter, not a feature.
 *
 * The income and expenditure comparison does NOT come from here: `finance.series`
 * already carries a `comparison` block computed server-side, and re-deriving it
 * client-side would be a second implementation of `previous_range` to keep in
 * step. `previousRange` is still used, for the window LABEL and to decide
 * whether a comparison is possible at all.
 *
 * Deliberately not polled. A comparison against a closed window cannot change.
 */
export function useFinanceComparison(widgets, params) {
  const previous = useMemo(
    () => previousRange(params?.date_from, params?.date_to),
    [params?.date_from, params?.date_to],
  )

  const previousParams = useMemo(
    () => ({ ...params, date_from: previous.from, date_to: previous.to }),
    [params, previous.from, previous.to],
  )

  const hasRange = Boolean(previous.from && previous.to)

  const summary = useWidgetQuery(widgets, 'finance.summary', previousParams, {
    enabled: hasRange && Boolean(widgets['finance.summary']) && Boolean(params?.company_id),
    refreshSeconds: 0,
    refreshOnFocus: false,
  })

  return { previous, summary: summary.data }
}

export default useFinanceData
