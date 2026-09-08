'use client'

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

/** Below this r², a fitted slope says nothing and no projection is offered. */
const MIN_FIT = 0.3

/** Fewer points than this and there is no trend to fit. */
const MIN_POINTS = 4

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

/**
 * One figure against the same figure last period.
 *
 * `higherIsBetter` decides the TONE, not the sign. Leavers rising and attendance
 * rising are both an increase and only one of them is good news, and a delta
 * component that colours by sign alone paints half of them the wrong colour.
 *
 * `unit: 'point'` marks a figure that is already a percentage, where the change
 * is measured in percentage points. Reporting "attendance up 4%" when it moved
 * from 90% to 93.6% is a different and wrong claim.
 */
export function delta(current, previous, { higherIsBetter = true, unit = 'count' } = {}) {
  if (!isNumber(current) || !isNumber(previous)) return null

  const change = current - previous
  const percent = previous === 0 ? null : (change / Math.abs(previous)) * 100
  const direction = change === 0 ? 'flat' : change > 0 ? 'up' : 'down'
  const good = change === 0 ? null : (change > 0) === higherIsBetter

  return {
    change,
    percent,
    direction,
    unit,
    tone: change === 0 ? 'secondary' : good ? 'success' : 'danger',
    icon: change === 0
      ? 'solar:minus-circle-broken'
      : change > 0 ? 'solar:arrow-right-up-broken' : 'solar:arrow-right-down-broken',
    label: formatDelta(change, percent, unit),
  }
}

export function formatDelta(change, percent, unit) {
  if (change === 0) return 'no change'
  const sign = change > 0 ? '+' : '−'
  const size = Math.abs(change)
  if (unit === 'point') return `${sign}${size.toFixed(1)} pts`
  if (isNumber(percent) && Math.abs(percent) < 1000) {
    return `${sign}${size} (${sign}${Math.abs(percent).toFixed(0)}%)`
  }
  return `${sign}${size}`
}

/**
 * The window immediately before this one, of the same length.
 *
 * Mirrors `dashboard/core/periods.py::previous_range` exactly, including its
 * reason: same LENGTH rather than same calendar unit, so a 10-day range compares
 * against the preceding 10 days. Comparing a part-month against a whole one is
 * the classic way to invent a trend.
 */
export function previousRange(from, to) {
  if (!from || !to) return { from: '', to: '' }
  const start = new Date(`${from}T00:00:00`)
  const end = new Date(`${to}T00:00:00`)
  const span = Math.round((end - start) / 86400000)

  const previousEnd = new Date(start)
  previousEnd.setDate(previousEnd.getDate() - 1)
  const previousStart = new Date(previousEnd)
  previousStart.setDate(previousStart.getDate() - span)

  const iso = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return { from: iso(previousStart), to: iso(previousEnd) }
}

// ---------------------------------------------------------------------------
// trend and forecast

/**
 * Least-squares fit over a series, with the goodness of fit reported.
 *
 * `r2` is returned rather than kept private because it is what decides whether
 * anything downstream is allowed to speak. A slope without it is a number that
 * looks equally confident whether the points lie on a line or scatter across the
 * card.
 *
 * @param {number[]} values  in order; nulls are skipped, not treated as zero —
 *                           a bucket with no data is not a bucket with none of
 *                           the thing being measured.
 */
export function fitTrend(values) {
  const points = (values || [])
    .map((value, index) => ({ x: index, y: value }))
    .filter((point) => isNumber(point.y))

  if (points.length < MIN_POINTS) {
    return { ok: false, reason: 'not-enough-points', points: points.length }
  }

  const n = points.length
  const meanX = points.reduce((sum, p) => sum + p.x, 0) / n
  const meanY = points.reduce((sum, p) => sum + p.y, 0) / n

  let covariance = 0
  let varianceX = 0
  points.forEach((p) => {
    covariance += (p.x - meanX) * (p.y - meanY)
    varianceX += (p.x - meanX) ** 2
  })

  if (varianceX === 0) return { ok: false, reason: 'no-variance', points: n }

  const slope = covariance / varianceX
  const intercept = meanY - slope * meanX

  let residual = 0
  let total = 0
  points.forEach((p) => {
    residual += (p.y - (intercept + slope * p.x)) ** 2
    total += (p.y - meanY) ** 2
  })
  const r2 = total === 0 ? 1 : 1 - residual / total

  return {
    ok: true,
    slope,
    intercept,
    r2,
    points: n,
    lastX: points[points.length - 1].x,
    predict: (x) => intercept + slope * x,
    confidence: r2 >= 0.7 ? 'strong' : r2 >= MIN_FIT ? 'moderate' : 'weak',
  }
}

/**
 * Continue a series `steps` buckets past its end.
 *
 * Returns `null` when the fit is too poor to project from, so the caller draws
 * no dashed tail rather than a confident-looking line through noise.
 *
 * `floor` and `ceiling` clamp the result into the range the quantity can
 * actually take — a headcount cannot go negative and an attendance rate cannot
 * exceed 100, and an unclamped linear extrapolation happily produces both.
 */
export function forecast(values, steps = 3, { floor = null, ceiling = null } = {}) {
  const trend = fitTrend(values)
  if (!trend.ok || trend.r2 < MIN_FIT) return null

  const clamp = (value) => {
    let out = value
    if (isNumber(floor)) out = Math.max(out, floor)
    if (isNumber(ceiling)) out = Math.min(out, ceiling)
    return out
  }

  const projected = []
  for (let step = 1; step <= steps; step += 1) {
    projected.push(clamp(trend.predict(trend.lastX + step)))
  }

  return {
    projected,
    slope: trend.slope,
    r2: trend.r2,
    confidence: trend.confidence,
    perBucket: trend.slope,
    method: `Least-squares trend over ${trend.points} points (r²=${trend.r2.toFixed(2)}).`,
  }
}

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
