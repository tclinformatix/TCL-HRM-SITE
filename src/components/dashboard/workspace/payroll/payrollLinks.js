'use client'

/**
 * Where a payroll figure ends.
 *
 * Every number on this page is a question that finishes on another screen — a
 * disbursement rate finishes on the run, an unpaid salary finishes on the record,
 * a missing employee finishes on the employee list. Those destinations are written
 * once here rather than inline at each tile, for the reason `hrLinks` gives: a
 * path spelled out in nine components is a path that gets renamed in eight.
 *
 * These are MENU features, the same slugs `menu-items.js` uses, because that is
 * what decides whether the route opens at all. `PayrollQuickLinks` checks them
 * before offering a link; a tile that deep-links without checking is offering a
 * route the reader may hit an Access Denied screen on, which is worse than a tile
 * that simply does not navigate.
 */

export const RUN_PAGE = '/payroll/payroll-run-management'
export const RECORD_PAGE = '/payroll/payroll-record-management'
export const PERIOD_PAGE = '/payroll/pay-period'
export const REPORTS_PAGE = '/payroll/payroll-reports'
export const BANK_ADVICE_PAGE = '/payroll/bank-advice'
export const SETTINGS_PAGE = '/payroll/payroll-settings'
export const TAX_PAGE = '/payroll/tax-management'
export const EMPLOYEE_PAGE = '/employees/employee-list'
export const SALARY_STRUCTURE_PAGE = '/salary/salary-structures'

/** The pages this dashboard is left for, with the feature that gates each. */
export const QUICK_LINKS = [
  { feature: 'payroll-run-management', href: RUN_PAGE, label: 'Payroll runs', icon: 'solar:play-circle-broken', group: 'Run payroll' },
  { feature: 'payroll-record-management', href: RECORD_PAGE, label: 'Payroll records', icon: 'solar:clipboard-list-broken', group: 'Run payroll' },
  { feature: 'pay-period', href: PERIOD_PAGE, label: 'Pay periods', icon: 'solar:calendar-mark-broken', group: 'Run payroll' },

  { feature: 'bank-advice', href: BANK_ADVICE_PAGE, label: 'Bank advice', icon: 'solar:letter-broken', group: 'Money out' },
  { feature: 'tax-management', href: TAX_PAGE, label: 'Tax management', icon: 'solar:bill-list-broken', group: 'Money out' },

  { feature: 'salary-structures', href: SALARY_STRUCTURE_PAGE, label: 'Salary structures', icon: 'solar:document-text-broken', group: 'Setup' },
  { feature: 'payroll-settings', href: SETTINGS_PAGE, label: 'Payroll settings', icon: 'solar:settings-broken', group: 'Setup' },
  { feature: 'employee-list', href: EMPLOYEE_PAGE, label: 'Employee list', icon: 'solar:users-group-rounded-broken', group: 'Setup' },

  { feature: 'payroll-reports', href: REPORTS_PAGE, label: 'Payroll report hub', icon: 'solar:chart-square-broken', group: 'Reports' },
]

export const QUICK_LINK_GROUPS = ['Run payroll', 'Money out', 'Setup', 'Reports']

/** One run, on the page that can calculate, finalise, approve and disburse it. */
export const runLink = (runId) =>
  runId ? `${RUN_PAGE}?id=${encodeURIComponent(runId)}` : RUN_PAGE

/**
 * The record sheet, narrowed as far as the page's own filters allow.
 *
 * Only the pay period and company are passed on, so a location-filtered reader
 * lands on a wider list than the tile they clicked. Callers say so rather than
 * implying the two match.
 */
export const recordLink = ({ payPeriod, company } = {}) => {
  const params = new URLSearchParams()
  if (payPeriod) params.set('pay_period_id', String(payPeriod))
  if (company) params.set('company', String(company))
  const query = params.toString()
  return query ? `${RECORD_PAGE}?${query}` : RECORD_PAGE
}

/** Everyone behind the change between two periods, on the Payroll Records page. */
export const compareLink = ({ payPeriod, comparePeriod, company } = {}) => {
  const params = new URLSearchParams({ tab: 'compare' })
  if (payPeriod) params.set('pay_period_id', String(payPeriod))
  if (comparePeriod) params.set('compare_period_id', String(comparePeriod))
  if (company) params.set('company', String(company))
  return `${RECORD_PAGE}?${params.toString()}`
}
