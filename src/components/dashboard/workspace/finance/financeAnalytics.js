'use client'

import { fmtCompact } from '@/components/dashboard/dashboardHelpers'
import { forecast } from '@/components/dashboard/forecasting'
import { severityRank } from './financeVisuals'

/**
 * Derived finance knowledge: margins, trend, forecast and the sentences they
 * produce.
 *
 * Everything here is a pure function of payloads the tab has already fetched,
 * so the whole insight layer costs no extra request -- the same rule
 * `hrAnalytics.js` follows, and for the same reason: a dashboard that calls a
 * second time to explain its own numbers will eventually explain numbers it is
 * no longer showing.
 *
 * ## Money arrives as strings
 *
 * Every amount from `analytics/finance` is a decimal STRING, deliberately: a
 * ledger balance of 27,920,020,089.069 does not survive a round trip through a
 * float, and `JSON.parse` would silently give back 27920020089.07. `amount()`
 * is the single place that converts, and it converts only for arithmetic and
 * display -- nothing here sends a number back.
 *
 * ## The two honesty rules
 *
 * **A ratio with no denominator is `null`, never 0.** `marginPct(0, 0)` is not
 * "a 0% margin"; it is a company that booked nothing, and the two render
 * differently (an em dash against a red zero).
 *
 * **A projection is never presented as a measurement.** `forecast` is imported
 * from `components/dashboard/forecasting` and returns `null` when the fit is
 * too poor; the insight builder marks whatever survives as a projection and
 * carries the method with it.
 */

export { delta, formatDelta, previousRange } from '@/components/dashboard/comparison'
export { fitTrend, forecast, withForecast } from '@/components/dashboard/forecasting'

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value)

/**
 * A decimal string from the API as a number, or `null`.
 *
 * `null` rather than 0 for an absent value: a widget that has not loaded and a
 * company that posted nothing are different, and only one of them should draw
 * a mark on a chart.
 */
export function amount(value) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** Every bucket's value for one measure, as numbers, in order. */
export const seriesOf = (buckets, key) => (buckets || []).map((row) => amount(row[key]))

/**
 * A percentage, or `null` when the denominator cannot support one.
 *
 * Returns `null` for a zero, absent or negative denominator. Negative matters:
 * a margin on negative revenue is arithmetically computable and means nothing,
 * and it was rendering as a confident positive percentage.
 */
export function marginPct(numerator, denominator) {
  const top = amount(numerator)
  const bottom = amount(denominator)
  if (!isNumber(top) || !isNumber(bottom) || bottom <= 0) return null
  return (top / bottom) * 100
}

/**
 * Days of cover at the current burn rate, or `null`.
 *
 * `null` -- not 0, and not Infinity -- whenever the burn is unknown or
 * non-positive. A company spending nothing has infinite runway, which is true
 * and useless; a dial pinned at zero says it runs out today, which is false.
 * Both are refusals, so both return `null` and the caller draws an em dash.
 */
export function runwayDays(available, dailyOutflow) {
  const cash = amount(available)
  const burn = amount(dailyOutflow)
  if (!isNumber(cash) || !isNumber(burn) || burn <= 0 || cash < 0) return null
  return Math.round(cash / burn)
}

/**
 * How far through the window we are, 0-1, or `null` for a window not in progress.
 *
 * Used to say "on this run rate" honestly: a result two days into a quarter is
 * not a quarter's result, and the insight that extrapolates it says which.
 */
export function windowProgress(from, to, today = new Date()) {
  if (!from || !to) return null
  const start = new Date(`${from}T00:00:00`)
  const end = new Date(`${to}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null

  const span = end - start
  if (span <= 0) return null
  const elapsed = today - start
  if (elapsed <= 0) return 0
  if (elapsed >= span) return null // finished: nothing left to extrapolate
  return elapsed / span
}

const money = (value) => (isNumber(value) ? fmtCompact(value) : '—')

/**
 * The findings for the insight panel, ranked.
 *
 * Each is `{key, tone, icon, title, detail, href, projection, confidence}` --
 * the shape `InsightPanel` already renders for HR. Nothing is emitted when the
 * underlying payload cannot support it, so a quiet period shows fewer cards
 * rather than more confident-looking guesses.
 */
export function buildFinanceInsights({
  summary, series, alerts, margins, apAgeing, budget, links = {},
} = {}) {
  const findings = []

  const position = summary?.position || {}
  const performance = summary?.performance || {}
  const buckets = series?.buckets || []
  const comparison = series?.comparison || null
  const alertGroups = alerts?.groups || []
  const groupOf = (key) => alertGroups.find((group) => group.key === key)

  // --- 1. The ledger identity. Always first when it fails: nothing else on the
  // page means anything if the books are out.
  if (position.balances === false) {
    findings.push({
      key: 'identity',
      tone: 'danger',
      icon: 'solar:danger-triangle-broken',
      title: `The ledger is out by ${money(amount(position.difference))}`,
      detail:
        'Assets do not equal liabilities plus equity plus the result to date. '
        + 'Every other figure on this page is drawn from the same ledger.',
      href: links.reports,
    })
  }

  // --- 2. The result, against the same window last period.
  const result = amount(performance.result)
  if (isNumber(result)) {
    const previous = comparison ? amount(comparison.result) : null
    const improving = isNumber(previous) && result > previous
    findings.push({
      key: 'result',
      tone: result >= 0 ? 'success' : 'danger',
      icon: result >= 0 ? 'solar:graph-up-broken' : 'solar:graph-down-broken',
      title: `${result >= 0 ? 'Surplus' : 'Deficit'} of ${money(Math.abs(result))} this period`,
      detail: isNumber(previous)
        ? `${money(amount(performance.income))} in against `
          + `${money(amount(performance.expenditure))} out. `
          + `${improving ? 'Better' : 'Worse'} than ${money(previous)} over the `
          + `preceding ${comparison.window?.label || 'period'}.`
        : `${money(amount(performance.income))} in against `
          + `${money(amount(performance.expenditure))} out.`,
      href: links.reports,
    })
  }

  // --- 3. Where the trend is heading. Only from the buckets actually drawn, and
  // only when the fit earns it -- `forecast` returns null otherwise.
  if (buckets.length >= 4) {
    const projection = forecast(seriesOf(buckets, 'result'), 1)
    if (projection) {
      const next = projection.projected[0]
      findings.push({
        key: 'result-trend',
        tone: projection.perBucket >= 0 ? 'success' : 'warning',
        icon: 'solar:chart-square-broken',
        title: `Next period tracking toward ${money(next)}`,
        detail: `${projection.method} The result is moving `
          + `${projection.perBucket >= 0 ? 'up' : 'down'} by about `
          + `${money(Math.abs(projection.perBucket))} a bucket.`,
        projection: true,
        confidence: projection.confidence,
      })
    }
  }

  // --- 4. Receivables: a setup gap and a business fact are different answers.
  const receivables = summary?.receivables
  if (receivables && receivables.available === false) {
    findings.push({
      key: 'receivables',
      tone: 'info',
      icon: 'solar:settings-broken',
      title: 'Receivables cannot be read yet',
      detail: receivables.reason,
      href: links.config,
    })
  }

  // --- 5. Unposted work, which every figure above silently excludes.
  const backlog = groupOf('voucher_backlog')
  const unposted = backlog?.count
  if (isNumber(unposted) && unposted > 0) {
    findings.push({
      key: 'unposted',
      tone: unposted > 50 ? 'danger' : 'warning',
      icon: 'solar:document-add-broken',
      title: `${unposted} voucher${unposted === 1 ? '' : 's'} not posted`,
      detail:
        'They move no balance, so nothing above counts them. A month-end that '
        + 'will not reconcile usually starts here.',
      href: links.vouchers,
    })
  }

  // --- 6. The margin, when the chart of accounts can support a gross one.
  // Stated only when it CAN be: an insight that says "no gross margin
  // available" is a setup note, and the tile already carries it.
  const netMargin = margins?.net_margin
  if (isNumber(netMargin) && margins?.gross_available) {
    const gross = margins.gross_margin
    findings.push({
      key: 'margin',
      tone: netMargin >= 0 ? 'success' : 'danger',
      icon: 'solar:pie-chart-2-broken',
      title: `Net margin of ${netMargin.toFixed(1)}%`,
      detail: isNumber(gross)
        ? `Gross ${gross.toFixed(1)}% on `
          + `${money(amount(margins.cogs))} of direct cost, leaving `
          + `${(gross - netMargin).toFixed(1)} points to overheads.`
        : 'Result as a share of income for the period.',
      href: links.reports,
    })
  }

  // --- 7. Payables past ninety days. The invoice-date caveat travels with it,
  // because "overdue" is not what this measures.
  const overdue = amount(apAgeing?.ap?.overdue_90)
  if (isNumber(overdue) && overdue > 0) {
    findings.push({
      key: 'ap-overdue',
      tone: 'warning',
      icon: 'solar:clock-circle-broken',
      title: `${money(overdue)} of payables over 90 days`,
      detail:
        'Aged from the supplier invoice date, not the due date, so a supplier '
        + 'on long terms can appear here while still within them.',
      href: links.payments,
    })
  }

  // --- 8. Budget overrun, when a sync has actually been run.
  if (budget?.available && budget.totals?.over_budget) {
    const utilisation = budget.totals.utilisation_pct
    findings.push({
      key: 'budget',
      tone: 'warning',
      icon: 'solar:wallet-broken',
      title: `Project budgets are ${money(Math.abs(amount(budget.totals.variance)))} over`,
      detail:
        `${isNumber(utilisation) ? `${utilisation.toFixed(0)}% ` : ''}committed and `
        + `spent against plan, as at ${budget.as_at}. Per project and cost type `
        + `-- not the same axis as the chart above.`,
      href: links.budget,
    })
  }

  // --- 9. Anything critical the cards above did not already cover. The alerts
  // band is near the bottom of the page, and a critical finding must not wait
  // for a scroll.
  const covered = new Set(findings.map((finding) => finding.key));
  ['ledger_out_of_balance', 'cash_goes_negative'].forEach((key) => {
    const group = groupOf(key)
    if (!group) return
    if (key === 'ledger_out_of_balance' && covered.has('identity')) return
    findings.push({
      key,
      tone: 'danger',
      icon: 'solar:danger-triangle-broken',
      title: group.label,
      detail: group.rows?.[0]?.title
        ? `${group.rows[0].title}. ${group.why}`
        : group.why,
      href: links.cash,
    })
  })

  return findings
}

/**
 * Rank findings so the page opens with the one that matters.
 *
 * Severity first, then the order they were built in -- which is the order the
 * builder above put them in deliberately, not an accident of object keys.
 */
export function rankFindings(findings) {
  const toneSeverity = { danger: 'critical', warning: 'warning', success: 'info', info: 'info' }
  return [...(findings || [])]
    .map((finding, index) => ({ finding, index }))
    .sort((a, b) => {
      const bySeverity =
        severityRank(toneSeverity[a.finding.tone]) - severityRank(toneSeverity[b.finding.tone])
      return bySeverity !== 0 ? bySeverity : a.index - b.index
    })
    .map((entry) => entry.finding)
}

export default buildFinanceInsights
