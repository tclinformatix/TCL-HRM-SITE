import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const BASE = `${BaseURL}/api/service_payroll`;

const query = (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') search.append(key, val);
    });
    const text = search.toString();
    return text ? `?${text}` : '';
};

const get = async (url) => {
    const response = await fetch(url, {
        headers: {
            Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
            'Content-Type': 'application/json',
        },
    });
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || error.detail || 'Request failed');
    }
    return response.json();
};

/**
 * The Payroll Record page's lists, paged and searched on the server.
 *
 * Both endpoints answer in full when no `page` is sent — other screens still call them that
 * way — and one page, searched as the employee list is ("toton" finds Tutan), when it is.
 */
export const payrollRecordApi = {
    /** `{ page, page_size, search, company_id, location_id }` → a page of runs. */
    runs: (params) => get(`${BASE}/payroll-runs/fetch-all/${query(params)}`),

    /**
     * `{ payroll_run_id, page, page_size, search }` → a page of records, plus `totals`
     * (gross, deductions, net) across every matching record and `run_record_count`.
     */
    records: (params) => get(`${BASE}/payroll-records/fetch-all/${query(params)}`),
};

export default payrollRecordApi;
