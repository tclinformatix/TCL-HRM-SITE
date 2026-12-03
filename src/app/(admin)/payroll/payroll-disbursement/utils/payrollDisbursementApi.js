import { http, normalizeParams } from '@/utils/httpClient';
import { PAYROLL_DISBURSEMENT_CONFIG } from '../config/module.config';

const ROOT = PAYROLL_DISBURSEMENT_CONFIG.apiBasePath;

const KEY_MAP = {
  company: 'company_id',
  companyId: 'company_id',
  pageSize: 'page_size',
};

const clean = (params = {}) => normalizeParams(params, { keyMap: KEY_MAP });

/**
 * The Payroll Disbursement page's API: what is left to pay, who is held, what was paid.
 *
 * Paying goes to `disburse`, which runs the same server code as the payroll run's
 * `mark-paid` endpoint — the voucher, idempotency, and refusals are identical — and
 * additionally takes `amounts` for part-payments.
 */
export const payrollDisbursementApi = {
  basePath: ROOT,

  /** Filter dropdowns (companies, locations, pay periods). */
  getUtils: (params = {}) =>
    http.get(`${ROOT}/utils/`, {
      params: clean(typeof params === 'string' ? { static: params } : params),
    }),

  /** Runs with anybody still to pay, paginated (also aliased as `get` for `useCrudList`). */
  runs: (params = {}) => http.get(`${ROOT}/runs/`, { params: clean(params) }),

  get: (params = {}) => payrollDisbursementApi.runs(params),

  /** KPI totals across the same filters. */
  summary: (params = {}) => http.get(`${ROOT}/summary/`, { params: clean(params) }),

  /** The company's disbursement defaults, readable by anyone who may disburse. */
  settings: (companyId) =>
    http.get(`${ROOT}/settings/`, { params: clean({ company_id: companyId }) }),

  holdCategories: () => http.get(`${ROOT}/hold-categories/`),

  /** The hold register — for one run (`run_id`) or a whole company (`company_id`). */
  holds: (params = {}) => http.get(`${ROOT}/holds/`, { params: clean(params) }),

  runDetail: (runId) => http.get(`${ROOT}/${runId}/`),

  /**
   * The run's records. `params` is a state name, or `{ state, location_id, search, page,
   * page_size }` — `state`: payable | unpaid | partial | held | paid | all.
   */
  records: (runId, params = 'all') =>
    http.get(`${ROOT}/${runId}/records/`, {
      params: clean(typeof params === 'string' ? { state: params } : params),
    }),

  /** The payment ledger; `{ search, page, page_size }` pages and searches it. */
  payments: (runId, params = {}) =>
    http.get(`${ROOT}/${runId}/payments/`, { params: clean(params) }),

  /** `{ employee_ids, payment_date, disbursement, amounts? }`. */
  disburse: (runId, data) => http.post(`${ROOT}/${runId}/disburse/`, data || {}),

  /** `{ employee_ids, category, reason }`. */
  hold: (runId, data) => http.post(`${ROOT}/${runId}/hold/`, data || {}),

  /** `{ hold_ids, note }`. */
  releaseHolds: (data) => http.post(`${ROOT}/holds/release/`, data || {}),
};

/**
 * One record row as the shared disbursement modal expects it: `id` is the employee code,
 * and the payment position (`outstanding`, `amount_paid`, `on_hold`) rides along.
 */
export const toModalRow = (row) => ({
  id: row.employee_id,
  employee_full_name: row.employee_full_name,
  is_paid: row.is_paid,
  net_salary: row.net_salary,
  amount_paid: row.amount_paid,
  outstanding: row.outstanding,
  on_hold: row.on_hold,
  hold_reason: row.hold?.reason || '',
  location_id: row.location_id,
  location_name: row.location_name,
  payment_method: row.last_payment_method || row.preferred_method || '',
});

/** Where the records sheet leaves a selection for the disbursement page to pick up. */
export const preselectKey = (runId) => `payroll-disbursement:preselect:${runId}`;

export default payrollDisbursementApi;
