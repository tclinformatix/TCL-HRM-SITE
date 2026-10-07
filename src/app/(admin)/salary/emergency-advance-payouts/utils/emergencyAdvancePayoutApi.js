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
     * - static: true -> { companies, status, kind }
     * - company_id, employee: true -> { employees: { count, next, results } }
     * - company_id, employee_id, pay_period: true -> { payperiods: { ..., results[].payroll_run_status } }
     */
    getUtils: (params = {}) => request(`${BASE}/utils/${toQuery(params)}`),

    /** Left/right panels of the create modal: last salary paid, last salary advance. */
    getEmployeeContext: (companyId, employeeId) =>
        request(`${BASE}/employee-context/${toQuery({ company_id: companyId, employee_id: employeeId })}`),

    /** What the modal may do for this employee and period: DISBURSE, NOT_MIGRATED or BLOCKED. */
    getPeriodState: (companyId, employeeId, payPeriodId) =>
        request(`${BASE}/period-state/${toQuery({
            company_id: companyId, employee_id: employeeId, pay_period_id: payPeriodId,
        })}`),

    get: ({ companyId, company_id, page = 1, pageSize = 10, page_size, ...filters }) =>
        request(`${BASE}/fetch-all/${toQuery({
            company_id: companyId || company_id,
            page,
            page_size: pageSize || page_size,
            ...filters,
        })}`),

    getById: (id) => request(`${BASE}/${id}/fetch/`),

    /** Save an emergency advance placeholder (NOT_MIGRATED). */
    create: (data) => request(`${BASE}/create/`, { method: 'POST', body: JSON.stringify(data) }),

    /** Pay the approved salary now as an early payout (DISBURSED). */
    disburse: (data) => request(`${BASE}/disburse/`, { method: 'POST', body: JSON.stringify(data) }),

    update: (id, data) => request(`${BASE}/${id}/update/`, { method: 'PATCH', body: JSON.stringify(data) }),

    delete: (id) => request(`${BASE}/${id}/delete/`, { method: 'DELETE' }),

    getHistory: (id = null) => request(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),
};

export default emergencyAdvancePayoutApi;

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
