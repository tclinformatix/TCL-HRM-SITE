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

const withCompany = (companyId, extra = '') =>
    `${companyId ? `?company_id=${companyId}` : ''}${extra ? `${companyId ? '&' : '?'}${extra}` : ''}`;

// Tax type enum (mirrors backend TaxType choices)
export const TAX_TYPES = [
    { value: 'VAT_INPUT', label: 'Input VAT (recoverable)' },
    { value: 'WITHHOLDING_AIT', label: 'Withholding AIT (deducted)' },
    { value: 'OTHER', label: 'Other' },
];

export const taxCodeApi = {
    getAll: async (companyId = null, pageSize = 20, page = 1) => {
        const url = `${API_BASE_URL}/api/accounting/tax-codes/fetch/${withCompany(companyId, `page_size=${pageSize}&page=${page}`)}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/tax-codes/create/${withCompany(companyId)}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/tax-codes/${id}/update/${withCompany(companyId)}`;
        const response = await fetch(url, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/tax-codes/${id}/delete/${withCompany(companyId)}`;
        const response = await fetch(url, { method: 'DELETE', headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/accounting/tax-codes/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};