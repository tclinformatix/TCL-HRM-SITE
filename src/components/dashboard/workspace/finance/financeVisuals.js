'use client'

/**
 * The finance page's visual vocabulary, in one place.
 *
 * Colour carries meaning on this page in a way it does not on the HR one, and
 * the meaning has to be the same in every band: if income is green in the trend
 * chart and teal in the KPI rail, a reader has to re-learn the legend at every
 * frame. `attendanceVisuals.js` is the same idea for the HR tab.
 *
 * The two rules worth stating:
 *
 * **Income green / expenditure red is about direction, not approval.** High
 * expenditure is not a failure and the red does not say it is; it says money
 * left. The RESULT tile is the one that gets a judgement, and it gets it from
 * its sign.
 *
 * **Severity maps to a Bootstrap variant once.** Every alert, chip and badge on
 * the page reads it from here, so a "critical" is the same red everywhere and a
 * new severity added on the backend cannot render as an undefined class.
 */

/** Series colours. Shared with the backend's own vocabulary by convention only. */
export const MONEY_COLORS = {
  income: '#22c55e',
  expenditure: '#ef4444',
  result: '#6366f1',
  cumulative: '#8b5cf6',
  // A projection is drawn in the series' own colour but dashed; grey would read
  // as a third measured series rather than as the same one continued.
  forecast: '#94a3b8',
}

/**
 * Cash-flow activities.
 *
 * Keyed on the backend's own uppercase constants (`reports.base.cashflow`) so
 * a payload can be coloured without a translation table in between. Three
 * distinguishable hues rather than a good/bad ramp: investing being negative
 * is normal and healthy, not a warning.
 */
export const ACTIVITY_COLORS = {
  OPERATING: '#22c55e',
  INVESTING: '#6366f1',
  FINANCING: '#f59e0b',
  CASH: '#06b6d4',
}

/**
 * Cycled across bank accounts in the cash donut.
 *
 * A categorical ramp, not a scale: these are unordered peers, so the colours
 * must be distinguishable from each other rather than expressing a magnitude.
 * Cycles when a company has more accounts than colours, which is acceptable
 * for a donut whose legend carries the names.
 */
export const BANK_COLORS = [
  '#6366f1', '#22c55e', '#06b6d4', '#8b5cf6',
  '#f59e0b', '#ec4899', '#14b8a6', '#a855f7',
]

/**
 * Ageing buckets, green through red.
 *
 * A SEQUENTIAL ramp, unlike the bank colours: these buckets are ordered, and a
 * categorical palette would hide the one thing the chart is for. Keyed on the
 * payables report's own bucket keys so no translation table sits in between.
 */
export const AGEING_COLORS = {
  current: '#22c55e',
  '1_30': '#84cc16',
  '31_60': '#f59e0b',
  '61_90': '#f97316',
  '90_plus': '#ef4444',
}

/**
 * Budget utilisation, by how much of the plan is gone.
 *
 * Green is not "good" here so much as "room left"; red is over. A project at
 * 98% is not failing, which is why the amber band is wide.
 */
export const budgetTone = (utilisationPct) => {
  if (typeof utilisationPct !== 'number' || !Number.isFinite(utilisationPct)) {
    return 'secondary'
  }
  if (utilisationPct > 100) return 'danger'
  if (utilisationPct >= 85) return 'warning'
  return 'success'
}

/** Balance-sheet section colours, used by the position tiles and the ledger band. */
export const POSITION_COLORS = {
  assets: '#6366f1',
  liabilities: '#f59e0b',
  equity: '#06b6d4',
}

/**
 * Backend severity -> Bootstrap variant.
 *
 * `info` rather than `secondary` for the lowest rung: these are findings, and a
 * grey finding reads as disabled.
 */
export const SEVERITY_VARIANT = {
  critical: 'danger',
  danger: 'danger',
  warning: 'warning',
  info: 'info',
}

/** Highest first, so a mixed list sorts by how much it matters. */
export const SEVERITY_RANK = { critical: 0, danger: 0, warning: 1, info: 2 }

export const severityVariant = (severity) => SEVERITY_VARIANT[severity] || 'warning'

export const severityRank = (severity) =>
  SEVERITY_RANK[severity] === undefined ? 3 : SEVERITY_RANK[severity]

/**
 * The icon for an alert group, by its backend key.
 *
 * A table with a fallback rather than a required entry: `finance.alerts` will
 * gain signals, and a new one must render with a generic icon rather than with
 * none at all. The keys are the backend's own group keys.
 */
const ALERT_ICONS = {
  ledger_out_of_balance: 'solar:scale-broken',
  cash_goes_negative: 'solar:wallet-money-broken',
  voucher_backlog: 'solar:document-add-broken',
  ap_over_90: 'solar:clock-circle-broken',
  gr_ir_open: 'solar:box-broken',
  voucher_numbering: 'solar:hashtag-square-broken',
  reversal_spike: 'solar:restart-broken',
  bank_unreconciled: 'solar:banknote-2-broken',
  period_open_past_end: 'solar:calendar-mark-broken',
  cash_concentration: 'solar:pie-chart-3-broken',
  missing_configuration: 'solar:settings-broken',
}

export const alertIcon = (key = '') =>
  ALERT_ICONS[key] || 'solar:danger-triangle-broken'

/**
 * A tone for a signed money figure.
 *
 * `neutral` at exactly zero rather than green: a result of nothing is not good
 * news, and painting it green is how a dormant company looked healthy.
 */
export const moneyTone = (value) => {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount === 0) return 'secondary'
  return amount > 0 ? 'success' : 'danger'
}
