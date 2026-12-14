import BaseURL from '@/components/utils/BaseURL'
import { handleApiError } from '@/utils/api'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * The four ERP lists a disbursement needs: bank accounts, cash floats, cheque books and
 * cost centres.
 *
 * Loans, salary advances and payroll runs all pay people, all need exactly these lists, and
 * all reach them through their own HRM module path. Written per module they would be twelve
 * near-identical functions, and the salary-advance module has already demonstrated what that
 * costs — its disbursement routes silently 404'd for a release because one copy was never
 * finished. So it is a factory over the module path instead.
 *
 * **Everything here returns `{ results, next }`**, which is the shape
 * `UniversalSearchableDropdown`'s `fetchOptions` expects. HRM proxies ERP's own payloads
 * verbatim (`{ cash_accounts: [...] }`, `{ cheque_books: [...] }`), so the mapping has to
 * happen somewhere; here means every picker in every module gets it, and a caller can pass
 * these straight to the dropdown with no adapter of its own.
 *
 * Each row keeps its original fields alongside the generated `label`, so a caller that needs
 * the ledger code, the free-leaf count or the cost centre's project can read them off the
 * selected option rather than fetching again.
 */

const API_BASE_URL = BaseURL

const getHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

const query = (params) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, value)
  })
  return search.toString()
}

const get = async (path, params) => {
  const response = await fetch(`${API_BASE_URL}${path}?${query(params)}`, {
    headers: getHeaders(),
  })
  return handleApiError(response)
}

/**
 * `next: null` on every one of these, and deliberately.
 *
 * None of the four is paginated by ERP — a company has a handful of bank accounts and cheque
 * books, not pages of them — and telling the dropdown otherwise would make it offer a "load
 * more" that fetches the same first page forever.
 */
const asOptions = (rows, toLabel) => ({
  results: (rows || []).map((row) => ({ ...row, label: toLabel(row) })),
  next: null,
})

/** Client-side, because these lists are small and HRM's proxies take no search parameter. */
const matching = (rows, search) => {
  const needle = String(search || '').trim().toLowerCase()
  if (!needle) return rows
  return rows.filter((row) => String(row.label).toLowerCase().includes(needle))
}

const bankLabel = (account) => [
  `${account.bank_name || 'Bank'} · ${account.account_number || ''}`.trim(),
  account.is_default ? '(default)' : '',
  account.ledger_account_code ? `→ ${account.ledger_account_code}` : '',
].filter(Boolean).join(' ')

const cashLabel = (account) => [
  account.code ? `${account.code} — ${account.name}` : account.name,
  account.is_default ? '(default)' : '',
].filter(Boolean).join(' ')

const chequeBookLabel = (book) => {
  const leaves = book.available_leaves === 1 ? '1 leaf left' : `${book.available_leaves} leaves left`
  const next = book.next_cheque_number ? `next #${book.next_cheque_number}` : 'no free leaf'
  return `${book.cheque_book_no} · ${book.bank_name || ''} ${book.account_number || ''} · ${leaves}, ${next}`
    .replace(/\s+/g, ' ')
    .trim()
}

const costCentreLabel = (centre) => [
  centre.name,
  centre.location_name ? `· ${centre.location_name}` : '',
  centre.project_name ? `· ${centre.project_name}` : '',
].filter(Boolean).join(' ')

/**
 * @param {string} basePath  the HRM module's route prefix — `'loan'`, `'salary-advances'`,
 *                           `'payroll-runs'`. Each mounts the same four picker endpoints.
 * @param {object} [options]
 * @param {string} [options.statusEndpoint]  the readiness pre-check's path. Loan and advance
 *   call it `erp-config-status`; payroll had `erp-accounting-status` routed long before this
 *   factory existed, and renaming a working endpoint to tidy a URL is not worth breaking a
 *   deployed client over.
 */
export const createPaymentSourceApi = (basePath, { statusEndpoint = 'erp-config-status' } = {}) => {
  const root = `/api/service_payroll/${basePath}`

  const fetchList = async (endpoint, key, toLabel, params, search) => {
    const data = await get(`${root}/${endpoint}/`, params)
    const { results, next } = asOptions(data?.[key], toLabel)
    return { results: matching(results, search), next }
  }

  return {
    bankAccounts: (companyId, search) => fetchList(
      'erp-bank-accounts', 'bank_accounts', bankLabel, { company_id: companyId }, search),

    cashAccounts: (companyId, search) => fetchList(
      'erp-cash-accounts', 'cash_accounts', cashLabel, { company_id: companyId }, search),

    /**
     * Narrowed to one bank account when one is chosen, and every company book otherwise.
     *
     * A cheque is drawn on the account its book belongs to, so the book decides the bank —
     * each row carries `bank_account_id`, and picking a book fills the account in. Requiring
     * the account first made the default-account case (nothing picked) impossible to pay
     * by cheque at all.
     */
    chequeBooks: (companyId, bankAccountId, search) => fetchList(
      'erp-cheque-books', 'cheque_books', chequeBookLabel,
      { company_id: companyId, bank_account_id: bankAccountId }, search),

    /**
     * The free pages of one cheque book, in page order — so the disburser can choose which
     * page a cheque is written on. Routed for `payroll-runs`,
     * `salary-advances` and `loan`.
     */
    chequeLeaves: async (companyId, chequeBookId) => {
      const data = await get(`${root}/erp-cheque-leaves/`,
        { company_id: companyId, cheque_book_id: chequeBookId })
      return (data?.leaves || []).map((leaf) => ({
        id: String(leaf.id),
        label: leaf.cheque_page_number,
        numeric_number: leaf.numeric_number,
      }))
    },

    costCenters: (companyId, locationReferenceId, search) => fetchList(
      'erp-cost-centers', 'cost_centers', costCentreLabel,
      { company_id: companyId, location_reference_id: locationReferenceId }, search),

    /** Whether ERP can accept a posting for this company at all, and what is missing. */
    configStatus: (companyId) => get(`${root}/${statusEndpoint}/`, { company_id: companyId }),
  }
}

/** The three modules that disburse. Import the one you need; they are otherwise identical. */
export const loanPaymentSources = createPaymentSourceApi('loan')
export const advancePaymentSources = createPaymentSourceApi('salary-advances')
export const payrollPaymentSources = createPaymentSourceApi(
  'payroll-runs', { statusEndpoint: 'erp-accounting-status' })

/**
 * The bank advice screen's own account picker.
 *
 * Only `bankAccounts` is routed under this prefix — an advice chooses the account the
 * salary is drawn on and nothing else. It exists separately from `payrollPaymentSources`
 * because of the *gate*, not the list: the payroll-run copy is gated on `mark-as-pay`,
 * and a finance user who handles bank correspondence without touching payroll has to be
 * able to fill this dropdown.
 */
export const bankAdvicePaymentSources = createPaymentSourceApi('payroll/bank-advice')

/** What each method needs, in the order the UI offers them. */
export const PAYMENT_METHODS = [
  { value: 'BANK', label: 'Bank Transfer', icon: 'solar:card-transfer-broken' },
  { value: 'CASH', label: 'Cash', icon: 'solar:wad-of-money-broken' },
  { value: 'CHEQUE', label: 'Cheque', icon: 'solar:bill-check-broken' },
]

// Not a way to pay, so not in PAYMENT_METHODS: a salary whose net was zero (all of it went
// to TDS, mess, a loan or an advance recovery) is closed by HRM with no cash and no voucher.
export const SETTLED_METHOD = 'SETTLED'

export const methodLabel = (value) =>
  value === SETTLED_METHOD
    ? 'Settled by deduction'
    : (PAYMENT_METHODS.find((m) => m.value === value) || {}).label || value || '—'
