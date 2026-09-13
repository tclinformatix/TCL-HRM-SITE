'use client'

/**
 * Comparing one figure against the same figure earlier.
 *
 * Domain-neutral, and shared by every analytics area that shows a change: HR
 * compares this period's attendance against last period's, Payroll compares one
 * pay period's cost against another's. These three functions were written for the
 * HR page and lived in `hr/hrAnalytics.js`; they are here because nothing in them
 * is about a workforce, and a second copy in `payroll/` would be a second place
 * for the polarity rule below to be got wrong.
 */

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)

/**
 * One figure against the same figure last period.
 *
 * `higherIsBetter` decides the TONE, not the sign. Leavers rising and attendance
 * rising are both an increase and only one of them is good news; deductions rising
 * and net pay rising are both an increase and only one of them is worth a green
 * badge. A delta component that colours by sign alone paints half of them wrong.
 *
 * `unit: 'point'` marks a figure that is already a percentage, where the change is
 * measured in percentage points. Reporting "attendance up 4%" when it moved from
 * 90% to 93.6% is a different and wrong claim.
 *
 * `unit: 'money'` marks an amount whose absolute size is meaningless without a
 * formatter — the caller supplies one, because only it knows the currency and the
 * precision the surrounding page is using.
 */
export function delta(current, previous, {
  higherIsBetter = true, unit = 'count', format = null,
} = {}) {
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
    label: formatDelta(change, percent, unit, format),
  }
}

export function formatDelta(change, percent, unit, format = null) {
  if (change === 0) return 'no change'
  const sign = change > 0 ? '+' : '−'
  const size = Math.abs(change)
  if (unit === 'point') return `${sign}${size.toFixed(1)} pts`
  // Money is never printed raw: an unformatted 1234567.89 in a badge is unreadable
  // at 0.68rem, which is the size these render at.
  if (unit === 'money' && typeof format === 'function') {
    return isNumber(percent) && Math.abs(percent) < 1000
      ? `${sign}${format(size)} (${sign}${Math.abs(percent).toFixed(0)}%)`
      : `${sign}${format(size)}`
  }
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
 * against the preceding 10 days. Comparing a part-month against a whole one is the
 * classic way to invent a trend.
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
