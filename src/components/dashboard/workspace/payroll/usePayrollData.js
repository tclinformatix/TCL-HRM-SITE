'use client'

import { useMemo } from 'react'
import useDashboardQuery from '@/hooks/useDashboardQuery'

/**
 * Every Payroll Analytics query, declared once.
 *
 * Same shape and the same reasoning as `hr/useHRData.js`. The bands still get
 * INDEPENDENT results — each slice carries its own `status`, `error` and `refetch`,
 * so a slow comparison cannot blank the cost tiles beside it. What is shared is the
 * *declaration*: one place that knows which endpoint and which refresh interval
 * belongs to each widget.
 *
 * The reason that matters here is the insight layer. `buildPayrollInsights` needs
 * the summary, the comparison, the exceptions, the deductions, the disbursement
 * and the forecast at once, and if it fetched them itself the page would ask for
 * each of them twice. `useDashboardQuery` de-duplicates by (service, endpoint,
 * params), so a second caller does join the first request — but relying on that as
 * the design rather than as a safety net means the interval and the parameters
 * have to be kept identical in two files by hand.
 *
 * ## Permissions
 *
 * `enabled` is the manifest's answer, not a check of our own. A widget the caller
 * may not see is not named in `tab.widgets` at all, so its query never runs and its
 * band never renders. There is deliberately no permission call in this file that
 * could disagree with the one the server already made.
 *
 * That is what gates disbursement. `payroll.disbursement` requires
 * `payroll-run-management:mark-as-pay` — the grant the disburse action itself
 * enforces — so for a payroll ANALYST the widget is absent from the manifest, this
 * hook never calls the endpoint, and the band never mounts. The endpoint would 403
 * them anyway; this is what stops them ever seeing a control for it.
 *
 * ## The two period parameters
 *
 * `pay_period` is the tab's own filter and is not in the shell's scope bar: no
 * other tab has a pay period. `compare_period` is the comparison band's second
 * selector. Both are threaded through here rather than read from a context,
 * because they change what almost every query returns and a hidden dependency on
 * them is how a band ends up showing one period under another's heading.
 */

/**
 * widget key -> [endpoint fallback, refresh seconds].
 *
 * The endpoint is read from the manifest first; this is the fallback for a
 * manifest that predates a widget. The refresh interval likewise defaults to the
 * widget's own `refresh_seconds`, which is where the volatility policy lives.
 */
const ENDPOINTS = {
  'payroll.summary': ['/api/dashboard/payroll/summary/', 120],
  'payroll.periods': ['/api/dashboard/payroll/periods/', 600],
  'payroll.deductions': ['/api/dashboard/payroll/deductions/', 900],
  'payroll.exceptions': ['/api/dashboard/payroll/exceptions/', 120],
  'payroll.forecast': ['/api/dashboard/payroll/forecast/', 900],
  'payroll.comparison': ['/api/dashboard/payroll/comparison/', 900],
  'payroll.disbursement': ['/api/dashboard/payroll/disbursement/', 120],
}

/** `tab.widgets` as a lookup, which is how every band asks "am I permitted". */
export function useWidgetMap(tab) {
  return useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )
}

/** One widget's query, disabled unless the manifest granted the widget. */
export function useWidgetQuery(widgets, key, params, extra = {}) {
  const widget = widgets[key]
  const [fallback, defaultRefresh] = ENDPOINTS[key] || [null, 300]

  return useDashboardQuery({
    endpoint: widget?.endpoint || fallback,
    params,
    enabled: Boolean(widget),
    refreshSeconds: widget?.refresh_seconds || defaultRefresh,
    refreshOnFocus: true,
    ...extra,
  })
}

/**
 * The whole payroll bundle for one scope and one period.
 *
 * @param {object} widgets  from `useWidgetMap`
 * @param {object} scoped   company/location/department + `pay_period`
 * @param {object} history  the same, WITHOUT a period — see below
 * @param {object} compare  `scoped` plus `compare_period`
 */
export function usePayrollData(widgets, { scoped, history, compare }) {
  // Period-scoped: these answer "this period".
  const summary = useWidgetQuery(widgets, 'payroll.summary', scoped)
  const deductions = useWidgetQuery(widgets, 'payroll.deductions', scoped)
  const exceptions = useWidgetQuery(widgets, 'payroll.exceptions', scoped)
  const disbursement = useWidgetQuery(widgets, 'payroll.disbursement', scoped)

  // Not period-scoped, deliberately. The history is the same answer whichever
  // period is selected — and it is what POPULATES the period selector, so passing
  // the selection down would make choosing a period refetch the list of periods.
  const periods = useWidgetQuery(widgets, 'payroll.periods', history)
  const forecast = useWidgetQuery(widgets, 'payroll.forecast', history)

  const comparison = useWidgetQuery(widgets, 'payroll.comparison', compare)

  return { summary, deductions, exceptions, disbursement, periods, forecast, comparison }
}

export default usePayrollData
