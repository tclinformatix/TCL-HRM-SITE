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

export const subsidiaryEntityApi = {
    getAll: async (companyId = null, pageSize = 20, page = 1, filters = {}) => {
        const queryParams = {
            page_size: pageSize,
            page: page,
            ...filters
        };
        const extra = Object.entries(queryParams)
            .filter(([, v]) => v !== undefined && v !== null && v !== '')
            .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
            .join('&');
        const url = `${API_BASE_URL}/api/accounting/subsidiary-entity/fetch-entities/${companyQuery(companyId, extra)}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getEntityTypes: async () => {
        const url = `${API_BASE_URL}/api/accounting/subsidiary-entity/entity-types/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/subsidiary-entity/create-entity/${companyQuery(companyId)}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/subsidiary-entity/${id}/update-entity/${companyQuery(companyId)}`;
        const response = await fetch(url, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    deactivate: async (id, companyId = null) => {
        const url = `${API_BASE_URL}/api/accounting/subsidiary-entity/${id}/deactivate-entity/${companyQuery(companyId)}`;
        const response = await fetch(url, { method: 'POST', headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/accounting/subsidiary-entity/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};