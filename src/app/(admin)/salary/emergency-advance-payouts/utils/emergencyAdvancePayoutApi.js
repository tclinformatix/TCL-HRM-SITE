import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const BASE = `${BaseURL}/api/service_payroll/emergency-advance-payouts`;

const getHeaders = () => ({
    Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
    'Content-Type': 'application/json',
});

const toQuery = (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
            query.append(key === 'companyId' ? 'company_id' : key, val);
        }
    });
    const text = query.toString();
    return text ? `?${text}` : '';
};

const request = async (url, options = {}) =>
    handleApiError(await fetch(url, { headers: getHeaders(), ...options }));

export const emergencyAdvancePayoutApi = {
    /**
     * Dropdown options:
     * - static: true -> { companies, status, route, next_action }
     * - company_id, employee: true -> { employees: { count, next, results } }
     * - company_id, employee_id, pay_period: true, scope: 'create' -> periods with the employee's payroll status
     */
    getUtils: (params = {}) => request(`${BASE}/utils/${toQuery(params)}`),

    /** Side panels of the create modal: last salary paid, last advance, open records. */
    getEmployeeContext: (companyId, employeeId) =>
        request(`${BASE}/employee-context/${toQuery({ company_id: companyId, employee_id: employeeId })}`),

    /**
     * What can be recorded for this employee and period: route, suggested and max amount, caps.
     * `recordId`: the record being edited, so its own open record does not block the period.
     */
    getCreationState: (companyId, employeeId, payPeriodId, recordId) =>
        request(`${BASE}/creation-state/${toQuery({
            company_id: companyId, employee_id: employeeId, pay_period_id: payPeriodId, record_id: recordId,
        })}`),

    get: ({ companyId, company_id, page = 1, pageSize = 10, page_size, ...filters }) =>
        request(`${BASE}/fetch-all/${toQuery({
            company_id: companyId || company_id,
            page,
            page_size: pageSize || page_size,
            ...filters,
        })}`),

    /** KPI counts across the list's filters (status and next step ignored). */
    getSummary: (params = {}) => request(`${BASE}/summary/${toQuery(params)}`),

    getById: (id) => request(`${BASE}/${id}/fetch/`),

    /** Where a record stands and its one next step. */
    getResolution: (id) => request(`${BASE}/${id}/resolution/`),

    /** Record a request. Moves no money; it starts Unresolved. */
    create: (data) => request(`${BASE}/create/`, { method: 'POST', body: JSON.stringify(data) }),

    /**
     * Several employees and pay periods at once: `{ company_id, reason, rows: [{ employee,
     * pay_period, amount, reason?, remarks?, acknowledge_over_cap }] }`. With `preview` nothing
     * is saved and each row's route, predicted maximum and warnings come back; otherwise every
     * row is recorded or none is (a refusal carries `rows: [{ index, error }]`).
     */
    bulkCreate: (data, { preview = false } = {}) =>
        request(`${BASE}/bulk-create/${preview ? '?preview=true' : ''}`, {
            method: 'POST', body: JSON.stringify(data),
        }),

    /** Pay the record from the employee's approved payroll — the disbursement modal's payload. */
    resolveViaPayroll: (id, data) =>
        request(`${BASE}/${id}/resolve/payroll/`, { method: 'POST', body: JSON.stringify(data) }),

    /** Raise the salary advance that resolves the record: `{ amount, remarks, submit_now }`. */
    startAdvance: (id, data) =>
        request(`${BASE}/${id}/resolve/advance/`, { method: 'POST', body: JSON.stringify(data) }),

    /**
     * Where each of `ids` stands now, brought up to date: `{ results: [{ id, employee_id,
     * employee_name, pay_period_name, location_name, amount, over_cap_acknowledged, resolution }],
     * missing }`. What a bulk action on the list acts on, so it never works from a stale row.
     */
    getBulkResolution: (companyId, ids) =>
        request(`${BASE}/bulk-resolution/${toQuery({ company_id: companyId, ids: ids.join(',') })}`),

    /**
     * Pay several records of **one** payroll run on one voucher: the disbursement modal's
     * payload plus `ids`. All or nothing; a refusal carries `rows: [{ id, error }]`.
     */
    bulkResolveViaPayroll: (data) =>
        request(`${BASE}/bulk-resolve/payroll/`, { method: 'POST', body: JSON.stringify(data) }),

    /**
     * Raise the advances of several records: `{ items: [{ id, amount }], remarks }`. Each is
     * raised or refused on its own: `{ results: [{ id, ok, advance_id?, error? }], raised, failed }`.
     */
    bulkStartAdvance: (data) =>
        request(`${BASE}/bulk-resolve/advance/`, { method: 'POST', body: JSON.stringify(data) }),

    /** Open records a payroll run should warn about, grouped by what they need. */
    getForRun: (payrollRunId) => request(`${BASE}/for-run/${toQuery({ payroll_run_id: payrollRunId })}`),

    update: (id, data) => request(`${BASE}/${id}/update/`, { method: 'PATCH', body: JSON.stringify(data) }),

    delete: (id) => request(`${BASE}/${id}/delete/`, { method: 'DELETE' }),

    getHistory: (id = null) => request(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),
};

export default emergencyAdvancePayoutApi;

/** The structured body of a thrown 400, or `{}` (`code: 'over_cap'`, bulk `rows`). */
export const errorBody = (err) => {
    try {
        const parsed = JSON.parse(err?.message || '');
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
};

/** A readable message from a thrown API error (400s arrive as a JSON string). */
export const errorText = (err, fallback = 'Something went wrong.') => {
    const raw = err?.message;
    if (!raw) return fallback;
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed === 'string') return parsed;
        if (parsed?.error) return Array.isArray(parsed.error) ? parsed.error.join(' ') : String(parsed.error);
        const first = Object.values(parsed || {})[0];
        return Array.isArray(first) ? first.join(' ') : String(first || fallback);
    } catch {
        return raw;
    }
};
