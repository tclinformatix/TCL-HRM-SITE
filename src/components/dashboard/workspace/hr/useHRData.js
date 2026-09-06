'use client'

import { useMemo } from 'react'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import { previousRange } from './hrAnalytics'

/**
 * Every HR Analytics query, declared once.
 *
 * ## Why one hook rather than a fetch inside each band
 *
 * The bands still get INDEPENDENT results — each slice below carries its own
 * `status`, `error` and `refetch`, so a slow hierarchy query cannot blank the
 * attendance tiles beside it. What is shared is the *declaration*: one place
 * that knows which endpoint and which refresh interval belongs to each widget.
 *
 * The reason that matters is the insight layer. `buildInsights` needs the
 * attendance summary, the leave summary, the headcount series and the data
 * quality payload at once in order to say anything worth reading, and if it
 * fetched them itself the page would ask for each of them twice.
 * `useDashboardQuery` de-duplicates by (service, endpoint, params), so in
 * practice a second caller joins the first request — but relying on that as the
 * design, rather than as a safety net, means the interval and the parameters
 * have to be kept identical in two files by hand. Here they are written once.
 *
 * ## Permissions
 *
 * `enabled` is the manifest's answer, not a check of our own. A widget the
 * caller may not see is not named in `tab.widgets` at all, so its query never
 * runs and its band never renders. There is deliberately no permission call in
 * this file that could disagree with the one the server already made.
 */

/**
 * widget key -> [endpoint fallback, refresh seconds].
 *
 * The endpoint is read from the manifest first; this is the fallback for a
 * manifest that predates a widget. The refresh interval likewise defaults to the
 * widget's own `refresh_seconds`, which is where the volatility policy lives.
 */
const ENDPOINTS = {
  'hr.workforce_summary': ['/api/dashboard/hr/workforce/summary/', 900],
  'hr.headcount_series': ['/api/dashboard/hr/workforce/series/', 900],
  'hr.attendance_summary': ['/api/dashboard/hr/attendance/summary/', 300],
  'hr.attendance_series': ['/api/dashboard/hr/attendance/series/', 600],
  'hr.attendance_breakdown': ['/api/dashboard/hr/attendance/breakdown/', 600],
  'hr.workforce_breakdown': ['/api/dashboard/hr/workforce/breakdown/', 900],
  'hr.leave_summary': ['/api/dashboard/hr/leave/summary/', 300],
  'hr.data_quality': ['/api/dashboard/hr/data-quality/', 900],
}

/** `tab.widgets` as a lookup, which is how every band asks "am I permitted". */
export function useWidgetMap(tab) {
  return useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )
}

/**
 * One widget's query.
 *
 * Exported because the two breakdown bands own a `by` dimension of their own and
 * cannot be served from the fixed set below — they call this directly with their
 * dimension appended. When their dimension happens to match the one the insight
 * layer asked for, the cache key matches too and there is still one request.
 */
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
 * The whole HR bundle for one scope and period.
 *
 * @param {object} widgets      from `useWidgetMap`
 * @param {object} queryParams  the shell's wire-vocabulary filters
 */
export function useHRData(widgets, queryParams) {
  const workforce = useWidgetQuery(widgets, 'hr.workforce_summary', queryParams)
  const headcountSeries = useWidgetQuery(widgets, 'hr.headcount_series', queryParams)
  const attendance = useWidgetQuery(widgets, 'hr.attendance_summary', queryParams)
  const attendanceSeries = useWidgetQuery(widgets, 'hr.attendance_series', queryParams)
  const leave = useWidgetQuery(widgets, 'hr.leave_summary', queryParams)
  const dataQuality = useWidgetQuery(widgets, 'hr.data_quality', queryParams)

  // Fixed at `department`, for the insight layer's "which group is worst"
  // finding. The band below it has a toggle; while that toggle is on
  // `department` — its default — both share one request.
  const attendanceByDepartment = useWidgetQuery(
    widgets, 'hr.attendance_breakdown', { ...queryParams, by: 'department' },
  )

  return {
    workforce,
    headcountSeries,
    attendance,
    attendanceSeries,
    leave,
    dataQuality,
    attendanceByDepartment,
  }
}

/**
 * The same period, one period earlier, for the deltas on the KPI rail.
 *
 * Two extra requests rather than a backend change: the providers already answer
 * for any window, so asking them for the previous one is a parameter, not a
 * feature. `previousRange` mirrors the backend's own `periods.previous_range`
 * rule — same LENGTH, not same calendar unit — so the comparison this draws is
 * the one the server would have drawn.
 *
 * Deliberately NOT polled. A comparison against a closed window cannot change,
 * so re-fetching it every five minutes would be pure cost.
 */
export function useHRComparison(widgets, queryParams) {
  const previous = useMemo(
    () => previousRange(queryParams?.date_from, queryParams?.date_to),
    [queryParams?.date_from, queryParams?.date_to],
  )

  const params = useMemo(
    () => ({ ...queryParams, date_from: previous.from, date_to: previous.to }),
    [queryParams, previous.from, previous.to],
  )

  const hasRange = Boolean(previous.from && previous.to)

  /** Never polled: a comparison against a closed window cannot change. */
  const once = (key) => ({
    enabled: hasRange && Boolean(widgets[key]),
    refreshSeconds: 0,
    refreshOnFocus: false,
  })

  const workforce = useWidgetQuery(
    widgets, 'hr.workforce_summary', params, once('hr.workforce_summary'),
  )
  const attendance = useWidgetQuery(
    widgets, 'hr.attendance_summary', params, once('hr.attendance_summary'),
  )

  return { previous, workforce: workforce.data, attendance: attendance.data }
}

export default useHRData
