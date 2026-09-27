import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;
const BASE = `${API_BASE_URL}/api/service_payroll/payroll/disbursement`;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const message = error.error || error.detail || error.message || 'API request failed';
        throw new Error(message);
    }
    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }
    return response.json();
};

// `useFetchList` passes camelCase; the server reads snake_case.
const KEY_MAP = { companyId: 'company_id', pageSize: 'page_size' };

const query = (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
            search.append(KEY_MAP[key] || key, val);
        }
    });
    const text = search.toString();
    return text ? `?${text}` : '';
};

const get = async (url) => handleApiError(await fetch(url, { headers: getHeaders() }));

const post = async (url, data) => handleApiError(await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data || {}),
}));

/**
 * The Payroll Disbursement page's API: what is left to pay, who is held, what was paid.
 *
 * Paying goes to `disburse`, which runs the same server code as the payroll run's old
 * `mark-paid` endpoint — the voucher, the idempotency and every refusal are identical — and
 * additionally takes `amounts` for part-payments.
 */
export const payrollDisbursementApi = {
    /** Filter dropdowns (companies, locations, pay periods) in `useDependencyDropdowns` shape. */
    getUtils: (params) => get(`${BASE}/utils/${query(params)}`),

    /** Runs with anybody still to pay, paginated. */
    runs: (params) => get(`${BASE}/runs/${query(params)}`),

    /** KPI totals across the same filters. */
    summary: (params) => get(`${BASE}/summary/${query(params)}`),

    /** The company's disbursement defaults, readable by anyone who may disburse. */
    settings: (companyId) => get(`${BASE}/settings/${query({ company_id: companyId })}`),

    holdCategories: () => get(`${BASE}/hold-categories/`),

    /**
     * The hold register — for one run (`run_id`) or a whole company (`company_id`). Add
     * `search`, and `page` / `page_size` for one page of it.
     */
    holds: (params) => get(`${BASE}/holds/${query(params)}`),

    runDetail: (runId) => get(`${BASE}/${runId}/`),

    /**
     * The run's records. `params` is a state name, or `{ state, location_id, search, page,
     * page_size }` — `state`: payable | unpaid | partial | held | paid | all. With `page` the
     * answer is one page (plus `counts` per state); without it, the whole filtered run.
     */
    records: (runId, params = 'all') => get(`${BASE}/${runId}/records/${query(
        typeof params === 'string' ? { state: params } : params)}`),

    /** The payment ledger; `{ search, page, page_size }` pages and searches it. */
    payments: (runId, params = {}) => get(`${BASE}/${runId}/payments/${query(params)}`),

    /** `{ employee_ids, payment_date, disbursement, amounts? }` — see the modal's submit. */
    disburse: (runId, data) => post(`${BASE}/${runId}/disburse/`, data),

    /** `{ employee_ids, category, reason }`. */
    hold: (runId, data) => post(`${BASE}/${runId}/hold/`, data),

    /** `{ hold_ids, note }`. */
    releaseHolds: (data) => post(`${BASE}/holds/release/`, data),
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
