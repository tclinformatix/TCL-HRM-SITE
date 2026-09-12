'use client'

/**
 * The one attendance palette, and the vocabulary that goes with it.
 *
 * Attendance statuses appear on this page in five places -- the day-mix bar, the
 * trend columns, the weekday chart, the KPI modals and the watchlist badges --
 * and they were coloured by whichever component happened to define them. The
 * moment two of them disagreed, "the amber band" stopped meaning anything and
 * the reader had to check a legend per chart.
 *
 * Colours are picked for what they have to survive rather than for how they look
 * in isolation: green/amber/red carry the ladder everybody already reads, blue
 * and violet mark the two kinds of leave (which are neither good nor bad), and
 * grey is reserved for *absence of data* -- never for a value. That last one is
 * the load-bearing choice on this page, because "not recorded" is a fact about
 * the sync and must never read as a sixth kind of attendance.
 */

export const STATUS_COLORS = {
  present: '#22c55e',
  late: '#f59e0b',
  half_day: '#eab308',
  on_leave: '#0ea5e9',
  exchanged_leave: '#8b5cf6',
  absent: '#ef4444',
  unrecorded: '#94a3b8',
}

/** The attendance rate's own colour, kept apart from the status hues. */
export const RATE_COLOR = '#6366f1'

/** Leave types, in the order a donut assigns them. */
export const TYPE_COLORS = [
  '#0ea5e9', '#6366f1', '#22c55e', '#f59e0b',
  '#8b5cf6', '#14b8a6', '#ef4444', '#94a3b8',
]

/**
 * The green/amber/red ladder for an attendance rate.
 *
 * 95 and 85 are the same thresholds the KPI tiles and the gauge use, stated once
 * so a tile and the dial beside it cannot disagree about whether 86% is amber.
 * `null` is secondary, never red: a period that owed no working days has no
 * rate, and colouring "not applicable" as a failure is a different claim.
 */
export const rateVariant = (rate) => {
  if (rate === null || rate === undefined) return 'secondary'
  if (rate >= 95) return 'success'
  if (rate >= 85) return 'warning'
  return 'danger'
}

/** A rate as text, with `null` reading as unknown rather than as zero. */
export const ratePercent = (rate) =>
  (rate === null || rate === undefined ? 'N/A' : `${Number(rate).toFixed(1)}%`)

export default STATUS_COLORS
