'use client'

import { fitTrend, forecast, withForecast } from '@/components/dashboard/forecasting'

/**
 * Derived HR knowledge: comparison, trend, forecast and the sentences they
 * produce.
 *
 * Everything here is a pure function of payloads the tab has already fetched, so
 * the whole insight and prediction layer costs no extra request. That is
 * deliberate — a dashboard that has to call a second time to say what its own
 * numbers mean will eventually show the meaning of numbers it is no longer
 * displaying.
 *
 * ## The rule this module is built around
 *
 * **A projection is never presented as a measurement.** Every forecast returned
 * from here carries the method that produced it and a `confidence`, and returns
 * `null` rather than a number when the inputs cannot support one. Three
 * conditions produce `null`, and each was a real way to mislead:
 *
 *   * too few points to fit anything (a two-point "trend" is a line through
 *     noise);
 *   * a fit so poor that the slope is meaningless (`r²` below `MIN_FIT`), which
 *     is what attendance data looks like when a sync has been intermittent;
 *   * a denominator the source itself has disclaimed — the attendance providers
 *     return `coverage_is_low` when most of a period was never recorded, and a
 *     forecast built on that is a forecast about the sync, not the workforce.
 *
 * The backend applies the same rule to its own figures: `WorkforceSummaryProvider`
 * refuses to publish a turnover rate because it has no headcount history to
 * average. `attritionRunRate` below is allowed to compute one only because
 * `hr.headcount_series` now supplies exactly that history — and it says so.
 */

/**
 * Smallest group the "worst performing" finding will name.
 *
 * Below this the rate is an anecdote: one person off sick puts a two-person team
 * at 50% and top of every ranking, every time.
 */
const MIN_GROUP = 3

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`

// ---------------------------------------------------------------------------
// comparison
//
// Moved to `components/dashboard/comparison.js` when the Payroll page needed the
// same three functions: nothing in them is about a workforce, and a second copy
// there would have been a second place for the `higherIsBetter` polarity rule to
// be got wrong. Re-exported rather than relocated at every call site, because
// `delta` reads as part of this module's vocabulary to the bands that use it.
export { delta, formatDelta, previousRange } from '@/components/dashboard/comparison'

// ---------------------------------------------------------------------------
// trend and forecast
//
// Moved to `components/dashboard/forecasting.js` when the Finance page needed
// the same two functions, for the same reason `delta` moved to `comparison.js`:
// nothing in a least-squares fit is about a workforce, and a second copy would
// be a second place for the "never present a projection as a measurement" rule
// to drift. Re-exported rather than relocated at every call site, because
// `forecast` reads as part of this module's vocabulary to the bands using it.
//
// Re-exported from the top-level import rather than with `export ... from`,
// because that form creates no LOCAL binding and `buildInsights` calls
// `forecast()` directly -- which would be a runtime ReferenceError no bundler
// catches.
export { fitTrend, forecast, withForecast }

/**
 * Annualised attrition, from the headcount series.
 *
 * The backend deliberately refuses to publish this from `hr.workforce_summary`,
 * and its reason is written on the payload: a rate needs an AVERAGE headcount
 * over the period and the employee table keeps no history to average. That
 * objection is answered here and only here — `hr.headcount_series` reconstructs
 * the headcount at every bucket, so the denominator exists.
 *
 * Returns `null` when it does not: an empty series, or a period so short that
 * annualising it multiplies noise by twelve.
 */
export function attritionRunRate(points, { minBuckets = 3 } = {}) {
  const rows = (points || []).filter((row) => isNumber(row.headcount))
  if (rows.length < minBuckets) return null

  const leavers = rows.reduce((sum, row) => sum + (row.leavers || 0), 0)
  const averageHeadcount = rows.reduce((sum, row) => sum + row.headcount, 0) / rows.length
  if (!averageHeadcount) return null

  const periodRate = (leavers / averageHeadcount) * 100
  // Buckets are equal-length by construction (`iter_buckets`), so the span in
  // buckets is the honest unit to annualise over.
  const annualised = periodRate * (12 / rows.length)

  return {
    leavers,
    averageHeadcount: Math.round(averageHeadcount),
    periodRate,
    annualised,
    method: `${leavers} leaver(s) over an average headcount of `
      + `${Math.round(averageHeadcount)} across ${rows.length} bucket(s), annualised.`,
    // Annualising fewer than six buckets is arithmetically fine and
    // journalistically reckless; the caller decides whether to print it.
    confidence: rows.length >= 6 ? 'moderate' : 'weak',
  }
}

/**
 * Where a partly-elapsed period is heading, from the rate so far.
 *
 * Not a regression — a straight pro-rata of the days actually owed. An
 * attendance rate is already a ratio, so the projection for the whole period is
 * the rate observed so far unless something changes; what this adds is the
 * portion of the period that is still unrecorded, which is the part a reader
 * looking at "91%" on the 4th of the month is most likely to misread.
 */
export function periodProgress(from, to, today = new Date()) {
  if (!from || !to) return null
  const start = new Date(`${from}T00:00:00`)
  const end = new Date(`${to}T00:00:00`)
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  const total = Math.round((end - start) / 86400000) + 1
  if (total <= 0) return null
  if (now >= end) return { elapsed: total, total, fraction: 1, complete: true }
  if (now < start) return { elapsed: 0, total, fraction: 0, complete: false }

  const elapsed = Math.round((now - start) / 86400000) + 1
  return { elapsed, total, fraction: elapsed / total, complete: false }
}

// ---------------------------------------------------------------------------
// the sentences

const insight = (key, tone, icon, title, detail, extra = {}) =>
  ({ key, tone, icon, title, detail, ...extra })

/**
 * Turn the fetched payloads into a handful of readable findings.
 *
 * Ordered by how much they should change what somebody does today, not by which
 * endpoint they came from. Capped by the caller, because a strip of twelve
 * observations is a wall of text that gets skimmed and then ignored — the same
 * reason the source article this dashboard was specified against gives for its
 * 80/20 rule.
 *
 * Every entry is a statement about data on the page. Nothing here invents a
 * benchmark or compares against an industry figure the system does not hold.
 */
export function buildInsights({
  workforce, attendance, leave, headcountSeries, attendanceSeries,
  dataQuality, breakdown, comparison,
} = {}) {
  const found = []

  // -- attendance, and whether it can be trusted at all -------------------
  const totals = attendance?.totals || {}
  const quality = attendance?.data_quality || {}

  if (quality.coverage_is_low) {
    found.push(insight(
      'coverage', 'warning', 'solar:danger-triangle-broken',
      'Attendance is largely unrecorded for this period',
      `Only ${Number(quality.coverage || 0).toFixed(0)}% of owed days have a record, so `
      + 'the rate below describes the attendance sync rather than the workforce. '
      + 'Every attendance figure on this page inherits that caveat.',
      { href: '/attendance/record-attendance', priority: 0 },
    ))
  } else if (isNumber(totals.rate)) {
    const change = comparison?.attendanceRate
    found.push(insight(
      'attendance-rate',
      totals.rate >= 95 ? 'success' : totals.rate >= 85 ? 'warning' : 'danger',
      'solar:clock-circle-broken',
      `Attendance is ${totals.rate.toFixed(1)}%`,
      change
        ? `${change.label} against the previous period, over `
          + `${totals.credited_days} of ${totals.working_days} owed days.`
        : `Over ${totals.credited_days} of ${totals.working_days} owed days.`,
      { href: '/attendance/record-attendance', priority: 1 },
    ))
  }

  // -- the worst group, which is the actionable half of a rate ------------
  //
  // `MIN_GROUP` is the whole subtlety here. The rows arrive worst-first, and the
  // worst row in real data is reliably a one-person group — "Unassigned", with
  // nobody in it but a single employee whose department was never set, scoring
  // 0%. Naming that as the finding is worse than saying nothing: it is a data
  // gap dressed up as a performance problem, it is not actionable, and the chart
  // beside it does not even draw the row (a zero-value bar is filtered out), so
  // the reader is pointed at a group they cannot see.
  const worst = (breakdown?.rows || [])
    .find((row) => isNumber(row.rate) && (row.employees || 0) >= MIN_GROUP)
  if (worst && isNumber(totals.rate) && worst.rate < totals.rate - 5) {
    found.push(insight(
      'worst-group', 'warning', 'solar:users-group-rounded-broken',
      `${worst.key} is ${(totals.rate - worst.rate).toFixed(1)} pts below the average`,
      `${worst.rate_display} across ${plural(worst.employees, 'person', 'people')}. An `
      + 'overall rate hides which group is carrying the shortfall; this is the one '
      + 'to look at first.',
      { priority: 2 },
    ))
  }

  // -- movement and where it is heading ----------------------------------
  const movement = workforce?.movement || {}
  if (isNumber(movement.net) && (movement.joiners || movement.leavers)) {
    found.push(insight(
      'movement', movement.net >= 0 ? 'success' : 'warning',
      movement.net >= 0 ? 'solar:user-plus-broken' : 'solar:user-minus-broken',
      `Headcount moved by ${movement.net > 0 ? '+' : ''}${movement.net}`,
      `${movement.joiners} joined and ${movement.leavers} left. `
      + 'Counted from joining and departure dates inside the period.',
      { href: '/employees/employee-list', priority: 3 },
    ))
  }

  const attrition = attritionRunRate(headcountSeries?.points)
  if (attrition && attrition.annualised > 0) {
    found.push(insight(
      'attrition',
      attrition.annualised >= 25 ? 'danger' : attrition.annualised >= 15 ? 'warning' : 'info',
      'solar:chart-square-broken',
      `Attrition is running at about ${attrition.annualised.toFixed(1)}% a year`,
      `${attrition.method} A run-rate, not a measured annual figure — it assumes the `
      + 'rest of the year looks like this period.',
      { projection: true, confidence: attrition.confidence, priority: 4 },
    ))
  }

  const headcountAhead = forecast(
    (headcountSeries?.points || []).map((point) => point.headcount), 3, { floor: 0 },
  )
  if (headcountAhead) {
    const last = headcountSeries.points[headcountSeries.points.length - 1]
    const projected = Math.round(headcountAhead.projected[2])
    if (last && projected !== last.headcount) {
      found.push(insight(
        'headcount-forecast',
        projected < last.headcount ? 'warning' : 'info',
        'solar:graph-new-broken',
        `On this trend, headcount reaches about ${projected} in three more `
        + `${headcountSeries.granularity || 'period'}s`,
        `${headcountAhead.method} A projection of the recent trend, not a plan — `
        + 'it knows nothing about hiring already approved.',
        { projection: true, confidence: headcountAhead.confidence, priority: 5 },
      ))
    }
  }

  // -- leave pressure ----------------------------------------------------
  if (leave && (leave.on_leave_today || leave.starting_within_7_days)) {
    found.push(insight(
      'leave-pressure', 'info', 'solar:suitcase-tag-broken',
      `${leave.on_leave_today} away today, ${leave.starting_within_7_days} more start this week`,
      leave.pending_requests
        ? `${leave.pending_requests} request(s) still awaiting a decision, so the `
          + 'figure for next week is a floor rather than a total.'
        : 'No requests are awaiting a decision, so next week is settled.',
      { href: '/leave-management/employee-leave-management', priority: 6 },
    ))
  }

  // -- the records that will break something later -----------------------
  const topIssue = (dataQuality?.issues || [])[0]
  if (topIssue && topIssue.count) {
    found.push(insight(
      'data-quality', 'warning', 'solar:shield-warning-broken',
      `${topIssue.count} ${topIssue.label.toLowerCase()}`,
      topIssue.why,
      { href: topIssue.action, priority: 7 },
    ))
  }

  if (dataQuality?.integrity?.cycles > 0) {
    found.push(insight(
      'hierarchy-cycle', 'danger', 'solar:refresh-circle-broken',
      `${dataQuality.integrity.cycles} cycle(s) in the reporting lines`,
      'A cycle stops an approval walking the chain, so requests routed through it '
      + 'will never reach anybody.',
      { href: '/employees/employee-hierarchy', priority: 0 },
    ))
  }

  return found.sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
}

export default buildInsights
