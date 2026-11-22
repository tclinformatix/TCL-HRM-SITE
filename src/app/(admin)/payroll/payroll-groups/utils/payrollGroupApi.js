import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const BASE = `${BaseURL}/api/service_payroll/payroll-groups`;

const headers = () => {
    const token = secureTokenManager.getToken('access_token');
    return { Authorization: token ? `Bearer ${token}` : '', 'Content-Type': 'application/json' };
};

const query = (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
        if (val === undefined || val === null || val === '') return;
        const apiKey = key === 'companyId' || key === 'company' ? 'company_id' : key;
        search.append(apiKey, val);
    });
    const text = search.toString();
    return text ? `?${text}` : '';
};

/**
 * Error thrown when an employee picked for a group is already in another group (HTTP 409).
 * `conflicts` is `[{ id, employee_id, name, group_id, group }]` — the modal lists them and
 * asks before resending with `move_existing`.
 */
export class GroupConflictError extends Error {
    constructor(message, conflicts) {
        super(message);
        this.name = 'GroupConflictError';
        this.conflicts = conflicts || [];
    }
}

const write = async (url, method, body) => {
    const response = await fetch(url, { method, headers: headers(), body: JSON.stringify(body) });
    if (response.status === 409) {
        const data = await response.json().catch(() => ({}));
        throw new GroupConflictError(data.error || 'Some employees are in another group.', data.conflicts);
    }
    return handleApiError(response);
};

export const toPayload = (form) => ({
    company: Number(form.company),
    name: String(form.name || '').trim(),
    description: String(form.description || '').trim(),
    is_active: form.is_active !== undefined ? Boolean(form.is_active) : true,
    employee_ids: (form.employee_ids || []).map(String),
    move_existing: Boolean(form.move_existing),
});

export const payrollGroupApi = {
    getUtils: async (params = {}) =>
        handleApiError(await fetch(`${BASE}/utils/${query(params)}`, { headers: headers() })),

    get: async ({ companyId, company_id, page = 1, pageSize = 20, page_size, ...rest } = {}) =>
        handleApiError(await fetch(
            `${BASE}/fetch-all/${query({
                company_id: companyId || company_id, page, page_size: pageSize || page_size, ...rest,
            })}`,
            { headers: headers() },
        )),

    getById: async (id) =>
        handleApiError(await fetch(`${BASE}/${id}/`, { headers: headers() })),

    /** Active groups with their member pks, for the payroll screens' group filter. */
    options: async (companyId) =>
        handleApiError(await fetch(`${BASE}/options/${query({ company_id: companyId })}`, { headers: headers() })),

    employees: async (companyId) =>
        handleApiError(await fetch(`${BASE}/employees/${query({ company_id: companyId })}`, { headers: headers() })),

    create: (form) => write(`${BASE}/create/`, 'POST', toPayload(form)),

    update: (id, form) => {
        const { company: _company, ...payload } = toPayload(form);
        return write(`${BASE}/${id}/update/`, 'PATCH', payload);
    },

    delete: async (id) =>
        handleApiError(await fetch(`${BASE}/${id}/delete/`, { method: 'DELETE', headers: headers() })),

    getHistory: async (id = null) =>
        handleApiError(await fetch(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`, { headers: headers() })),

    getModelHistory: async () =>
        handleApiError(await fetch(`${BASE}/model-history/`, { headers: headers() })),
};

export default payrollGroupApi;
