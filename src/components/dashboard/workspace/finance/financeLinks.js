'use client'

/**
 * Where a finance figure goes when you click it.
 *
 * ## Every parameter name here was read off the destination, not guessed
 *
 * `hrLinks.js` carries the same warning for the same reason: three of its
 * routes were written from memory and 404'd, and a dead deep-link is worse
 * than no deep-link because the reader concludes the data is missing rather
 * than the URL. The builders below only emit parameters the target page
 * actually reads:
 *
 *   * `/accounting/accounting-reports/explorer` -> `company`, `account`,
 *     `start_date`, `end_date`, `path`
 *   * `/accounting/bank-reconciliation`         -> `company`, `bank`
 *   * `/accounting/chart-of-accounts`           -> `company`, `search`,
 *     `account_type`, `show_inactive`, `view_mode`
 *   * `/accounting/accounting-configuration`    -> `company`, `step`
 *   * `/accounting/voucher-management`          -> reads NONE. A company
 *     parameter on it would be silently ignored, so none is sent.
 *
 * Note the date parameters on the explorer are `start_date`/`end_date`, not the
 * `date_from`/`date_to` the API and the rest of this dashboard speak. That
 * mismatch is real and is translated here rather than at each call site.
 */

export const ACCOUNTING_REPORTS = '/accounting/accounting-reports'
export const ACCOUNT_EXPLORER = '/accounting/accounting-reports/explorer'
export const GENERAL_LEDGER = '/accounting/accounting-reports/general-ledger'
export const VOUCHER_MANAGEMENT = '/accounting/voucher-management'
export const VOUCHER_DETAILS = '/accounting/voucher-details'
export const CHART_OF_ACCOUNTS = '/accounting/chart-of-accounts'
export const BANK_RECONCILIATION = '/accounting/bank-reconciliation'
export const CASH_MANAGEMENT = '/accounting/cash-management'
export const PAYMENT_MANAGEMENT = '/accounting/payment-management'
export const RECEIPT_MANAGEMENT = '/accounting/receipt-management'
export const ACCOUNTING_CONFIG = '/accounting/accounting-configuration'
export const PLANNING_PROJECTS = '/planning-forecasting/projects'

/** `?a=1&b=2`, with empty values dropped so no page receives `?company=`. */
const query = (params) => {
  const search = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  })
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ''
}

const withQuery = (path, params) => `${path}${query(params)}`

/** One voucher, by its ERP id. The only path-parameter route on this page. */
export const voucherLink = (entryId) =>
  entryId ? `${VOUCHER_DETAILS}/${entryId}` : VOUCHER_MANAGEMENT

/**
 * One account's movement, over the window the dashboard is showing.
 *
 * The closest thing the app has to a drill-down today. A real one arrives with
 * `finance.drilldown`; until then a reader clicking an account lands on the
 * same account and the same dates rather than on an unfiltered explorer.
 */
export const accountLink = (companyId, accountId, { from, to } = {}) =>
  withQuery(ACCOUNT_EXPLORER, {
    company: companyId,
    account: accountId,
    start_date: from,
    end_date: to,
  })

export const reportsLink = (companyId) =>
  withQuery(ACCOUNTING_REPORTS, { company: companyId })

export const chartOfAccountsLink = (companyId, { accountType } = {}) =>
  withQuery(CHART_OF_ACCOUNTS, { company: companyId, account_type: accountType })

export const reconciliationLink = (companyId, { bankAccountId } = {}) =>
  withQuery(BANK_RECONCILIATION, { company: companyId, bank: bankAccountId })

/**
 * The setup page, optionally at one step.
 *
 * `step` is what turns "receivables are not configured" from a statement into
 * an action: the tile links to the step that fixes it rather than to the top of
 * a setup wizard.
 */
export const configLink = (companyId, { step } = {}) =>
  withQuery(ACCOUNTING_CONFIG, { company: companyId, step })

/**
 * Project budgets, which live in planning & forecasting rather than accounting.
 *
 * There is no GL budget page to link to, because there is no GL budget --
 * `finance.budget_variance` reads the project budget engine's materialised
 * rows, and this is where those are maintained. `/planning-forecasting/projects`
 * reads `company_id` (verified: `projects/page.jsx`); a project's own page is a
 * path parameter keyed on its `project_code`, which is the key the widget
 * emits.
 */
export const budgetsLink = (companyId) =>
  withQuery(PLANNING_PROJECTS, { company_id: companyId })

export const projectBudgetLink = (projectCode) =>
  projectCode ? `${PLANNING_PROJECTS}/${encodeURIComponent(projectCode)}` : PLANNING_PROJECTS

/** Cash and payments pages read no parameters; linked plainly so none is implied. */
export const cashLink = () => CASH_MANAGEMENT
export const paymentsLink = () => PAYMENT_MANAGEMENT
export const receiptsLink = () => RECEIPT_MANAGEMENT
export const vouchersLink = () => VOUCHER_MANAGEMENT

/**
 * An alert's `action` hint resolved against the table above.
 *
 * `finance.alerts` emits `{route: 'config', params: {step: 'fiscalperiod'}}`
 * rather than a path, deliberately: this file is the one place that knows a
 * route's parameter names, and every one of them was read off the destination
 * page. Emitting URLs from Django would put that knowledge in a second service
 * where nobody would think to update it.
 *
 * An unrecognised route returns `undefined`, which renders the row as plain
 * text. A finding a reader cannot click is a small loss; one that sends them to
 * a 404 reads as data loss.
 */
export const alertLink = (action, companyId) => {
  const params = action?.params || {}
  switch (action?.route) {
    case 'vouchers': return vouchersLink()
    case 'reports': return reportsLink(companyId)
    case 'cash': return cashLink()
    case 'payments': return paymentsLink()
    case 'receipts': return receiptsLink()
    case 'reconciliation': return reconciliationLink(companyId)
    case 'config': return configLink(companyId, { step: params.step })
    case 'accounts':
      return chartOfAccountsLink(companyId, { accountType: params.account_type })
    default: return undefined
  }
}

/**
 * Alert groups whose row ids are journal-entry ids, and can therefore open a
 * voucher.
 *
 * Every other group's rows are keyed on something else -- a supplier id, a
 * document number, the literal string `ar_control` -- and handing any of those
 * to `/accounting/voucher-details/<id>` produces a page that looks like the
 * voucher was deleted.
 */
export const VOUCHER_ROW_GROUPS = new Set(['voucher_backlog', 'reversal_spike'])
