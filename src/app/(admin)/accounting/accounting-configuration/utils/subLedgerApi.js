import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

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
        const err = new Error(error.error || error.detail || 'API request failed');
        err.status = response.status;
        throw err;
    }
    return response.json();
};

const companyQuery = (companyId, extra = '') => {
    const params = [];
    if (companyId) params.push(`company_id=${companyId}`);
    if (extra) params.push(extra);
    return params.length ? `?${params.join('&')}` : '';
};

// Entity types that a control account may be tagged with (drives allow_* flags)
export const SUBLEDGER_ENTITY_FLAGS = [
    { key: 'allow_supplier', label: 'Supplier', icon: 'solar:box-broken' },
    { key: 'allow_customer', label: 'Customer', icon: 'solar:user-rounded-broken' },
    { key: 'allow_employee', label: 'Employee', icon: 'solar:user-id-broken' },
    { key: 'allow_project', label: 'Project', icon: 'solar:folder-broken' },
    { key: 'allow_equipment', label: 'Equipment', icon: 'solar:wrench-broken' },
    { key: 'allow_fixed_asset', label: 'Fixed Asset', icon: 'solar:buildings-3-broken' },
];

export const STRICTNESS_OPTIONS = [
    { value: 'OPTIONAL', label: 'Optional — tag allowed, not required' },
    { value: 'REQUIRED', label: 'Required — tag mandatory for posting' },
];

export const subLedgerApi = {
    getAll: async (companyId = null, pageSize = 20, page = 1) => {
        const url = `${API_BASE_URL}/api/accounting/subledger-policy/fetch-policies/${companyQuery(companyId, `page_size=${pageSize}&page=${page}`)}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getForAccount: async (accountId, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/subledger-policy/get-policy-for-account/${accountId}/${companyQuery(companyId)}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/subledger-policy/create-policy/${companyQuery(companyId)}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/subledger-policy/${id}/update-policy/${companyQuery(companyId)}`;
        const response = await fetch(url, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    deactivate: async (id, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/subledger-policy/${id}/deactivate-policy/${companyQuery(companyId)}`;
        const response = await fetch(url, { method: 'POST', headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/accounting/subledger-policy/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};