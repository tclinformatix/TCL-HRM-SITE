'use client'

/**
 * Derived payroll knowledge: what the figures on this page mean.
 *
 * Every function here is pure and reads payloads the tab has already fetched, so
 * the whole insight layer costs no extra request. Same rule as `hrAnalytics`, and
 * for the same reason: a dashboard that calls a second time to explain its own
 * numbers will eventually explain numbers it is no longer showing.
 *
 * ## The rule this module is built around
 *
 * **Nothing here invents a benchmark.** There is no "payroll should be 30% of
 * revenue" in this codebase and none is asserted. Every finding is a statement
 * about two figures that are both on the screen — this period against that one,
 * this family against the total, paid against owed. The one forward-looking figure
 * on the page comes from `payroll.forecast`, which names its own omissions on the
 * response, and this module repeats them rather than smoothing them over.
 *
 * ## Money is compared in whole units, and that matters
 *
 * The backend sends money as decimal STRINGS so no precision is lost crossing
 * JSON. `Number(...)` on the way into a comparison is deliberate and safe — these
 * are ratios and directions for display, never a figure anybody is paid from — but
 * it has to happen in one place, which is `amount()` below, rather than scattered
 * through nine components each doing it slightly differently.
 */

import { delta } from '@/components/dashboard/comparison'
import { fmtAmount, fmtCompact } from '@/components/dashboard/dashboardHelpers'

/** A money string from the API as a number. The single conversion point. */
export const amount = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export const money = (value) => fmtAmount(amount(value))
export const compact = (value) => fmtCompact(amount(value))

export const percent = (value) =>
  value === null || value === undefined ? 'N/A' : `${Number(value).toFixed(1)}%`

/** A money delta, formatted with the same compact notation the tiles use. */
export const moneyDelta = (current, previous, { higherIsBetter = true } = {}) =>
  delta(amount(current), amount(previous), {
    higherIsBetter, unit: 'money', format: fmtCompact,
  })

/**
 * Disbursement rate to a colour.
 *
 * 99 rather than 100 for green: a period is routinely one rounding-sized record
 * short of complete while a single correction is reissued, and painting that red
 * every month teaches people to ignore the colour.
 */
export const rateVariant = (rate) => {
  if (rate === null || rate === undefined) return 'secondary'
  if (rate >= 99) return 'success'
  if (rate >= 80) return 'warning'
  return 'danger'
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)

const insight = (key, tone, icon, title, detail, extra = {}) =>
  ({ key, tone, icon, title, detail, ...extra })

/**
 * The findings, ordered by how much they should change what somebody does today.
 *
 * Not by which endpoint they came from, and not by size of number. A failed ledger
 * posting is a smaller figure than the month's gross and a far more urgent one.
 *
 * @param {object} summary       `payroll.summary` payload
 * @param {object} comparison    `payroll.comparison` payload
 * @param {object} exceptions    `payroll.exceptions` payload
 * @param {object} deductions    `payroll.deductions` payload
 * @param {object} disbursement  `payroll.disbursement` payload, or null when the
 *                               reader may not disburse — in which case the
 *                               disbursement findings are simply absent rather
 *                               than being asserted from the summary's rate, which
 *                               would tell them about work they cannot do.
 * @param {object} forecast      `payroll.forecast` payload
 */
export function buildPayrollInsights({
  summary, comparison, exceptions, deductions, disbursement, forecast,
} = {}) {
  const found = []

  // -- what is broken, first ---------------------------------------------
  //
  // The exception groups arrive worst-first from the provider, which already
  // knows which of its five checks is the most severe. Re-deciding that here
  // would be a second opinion that could disagree with the panel below.
  const worstException = (exceptions?.groups || [])[0]
  if (worstException?.count) {
    found.push(insight(
      'exception', worstException.severity === 'danger' ? 'danger' : 'warning',
      'solar:shield-warning-broken',
      `${worstException.count} ${worstException.label.toLowerCase()}`,
      worstException.why,
      { priority: 0 },
    ))
  }

  // -- people this period missed -----------------------------------------
  const coverage = summary?.coverage
  if (coverage?.missing > 0) {
    found.push(insight(
      'coverage', 'warning', 'solar:user-cross-broken',
      `${coverage.missing} of ${coverage.expected} employees have no payroll record`,
      `${coverage.basis} A payroll that ran for everybody else looks finished from `
      + 'every other angle on this page.',
      { priority: 1 },
    ))
  }

  // -- what it cost, and whether that is a change ------------------------
  const totals = summary?.totals
  if (totals && amount(totals.gross) > 0) {
    // `movement.gross` is THIS period minus the comparison period, so the sign
    // describes the period the sentence is about. It was the other way round
    // once, and reported a payroll that had fallen by two thirds as "up 205%".
    const movement = comparison?.movement?.gross
    const against = comparison?.comparison?.name
    found.push(insight(
      'cost', 'info', 'solar:banknote-2-broken',
      `Gross payroll is ${compact(totals.gross)} across ${totals.employees} people`,
      movement && against && isNumber(movement.change_percent)
        ? `${movement.change_percent >= 0 ? 'Up' : 'Down'} `
          + `${Math.abs(movement.change_percent).toFixed(1)}% on ${against} `
          + `(${compact(Math.abs(amount(movement.change)))}).`
        : `Net pay of ${compact(totals.net)} after ${compact(totals.deductions)} of `
          + 'deductions.',
      { priority: 2 },
    ))
  }

  // -- and what explains the change --------------------------------------
  //
  // The single most useful sentence this page can produce. A cost that moved is
  // a fact; the group of people that moved it is something to act on.
  const reconciliation = comparison?.reconciliation
  if (reconciliation && amount(reconciliation.net_change) !== 0) {
    const parts = [...(reconciliation.parts || [])]
      .filter((part) => amount(part.amount) !== 0)
      .sort((a, b) => Math.abs(amount(b.amount)) - Math.abs(amount(a.amount)))
    const biggest = parts[0]
    if (biggest) {
      const direction = amount(biggest.amount) >= 0 ? 'adding' : 'removing'
      found.push(insight(
        'reconciliation', 'primary', 'solar:transfer-horizontal-broken',
        `Most of the movement is "${biggest.label.toLowerCase()}"`,
        // Compact, like every other figure in this panel. Full precision belongs
        // in the table the reader opens to check it, not in a summary sentence
        // sitting beside "3.8M".
        `${biggest.count} ${biggest.count === 1 ? 'person is' : 'people are'} ${direction} `
        + `${compact(Math.abs(amount(biggest.amount)))}, against a net `
        + `${amount(reconciliation.net_change) >= 0 ? 'rise' : 'fall'} of `
        + `${compact(Math.abs(amount(reconciliation.net_change)))}.`
        + (reconciliation.balances ? '' : ` ${reconciliation.note}`),
        { priority: 3, tone: reconciliation.balances ? 'primary' : 'warning' },
      ))
    }
  }

  // -- money still to move -----------------------------------------------
  //
  // Only for a reader who can move it. `disbursement` is null when the manifest
  // withheld the widget, and the finding disappears with it rather than being
  // reconstructed from the summary's rate.
  if (disbursement?.totals?.unpaid_count > 0) {
    const { totals: pay } = disbursement
    found.push(insight(
      'outstanding', rateVariant(pay.rate) === 'danger' ? 'danger' : 'warning',
      'solar:hand-money-broken',
      `${compact(pay.outstanding)} has not been disbursed`,
      `${pay.unpaid_count} of ${pay.employees} salaries are still unpaid across `
      + `${pay.runs_awaiting} run${pay.runs_awaiting === 1 ? '' : 's'}. `
      + `${percent(pay.rate)} of this period's net pay has left the account.`,
      { priority: 1.5 },
    ))
  }

  // -- where the money went ----------------------------------------------
  //
  // Named by SHARE, not by rank, and the distinction is the finding: "tax is 62%
  // of everything deducted" is actionable in a way "tax is the largest deduction"
  // is not, because the second is true in almost every company every month.
  const families = deductions?.families || []
  if (families.length > 1) {
    const totalDeducted = families.reduce((sum, family) => sum + amount(family.total), 0)
    const largest = families.reduce(
      (best, family) => (amount(family.total) > amount(best.total) ? family : best),
      families[0],
    )
    const share = totalDeducted ? (amount(largest.total) / totalDeducted) * 100 : 0
    if (share >= 40) {
      found.push(insight(
        'deduction-concentration', 'info', 'solar:sort-vertical-broken',
        `${largest.label} is ${share.toFixed(0)}% of everything deducted`,
        `${money(largest.total)} of ${money(totalDeducted)}. Payroll applies the `
        + 'families in a fixed order, and the last one is what goes short when a '
        + 'salary cannot cover them all.',
        { priority: 4 },
      ))
    }
  }

  // -- next period -------------------------------------------------------
  //
  // Marked as a projection, and the backend's own list of what it does not model
  // travels with it. `payroll.forecast` states a base and three adjustments from
  // records that already exist; it is not a model, and it is not presented as one.
  const estimate = forecast?.estimate
  if (estimate && isNumber(Number(estimate.change_percent))) {
    const change = Number(estimate.change_percent)
    found.push(insight(
      'forecast', Math.abs(change) >= 10 ? 'warning' : 'info', 'solar:graph-new-broken',
      `${forecast.next_period?.name || 'Next period'} is estimated at `
      + `${compact(estimate.gross)}`,
      `${change >= 0 ? 'Up' : 'Down'} ${Math.abs(change).toFixed(1)}% on `
      + `${forecast.base_period?.name || 'the last settled period'}. `
      + (forecast.not_modelled?.length
        ? `Does not model: ${forecast.not_modelled.join('; ')}.`
        : 'An estimate from records that already exist, not a model.'),
      { projection: true, confidence: 'moderate', priority: 5 },
    ))
  }

  return found.sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
}

export default buildPayrollInsights
