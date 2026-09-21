import { secureTokenManager } from '@/utils/secureTokenManager';
import BaseURL from '@/components/utils/BaseURL';

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const API_BASE_URL = BaseURL

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const message = error.error || error.detail || 'API request failed';
        const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/);
        const err = new Error(nonFieldMatch ? nonFieldMatch[1] : (typeof message === 'object' ? JSON.stringify(message) : message));
        err.status = response.status;
        err.body = error;
        throw err;
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

export const industryApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    queryParams.append(key, val);
                }
            });
        }
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/industry/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    get: async (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
        const queryParams = new URLSearchParams();

        if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
            const { page: p, pageSize: ps, search: s, filters: f = {}, ...rest } = compIdOrParams;
            if (p) queryParams.append('page', p);
            if (ps) queryParams.append('page_size', ps);
            if (s) queryParams.append('search', s);

            const allFilters = { ...rest, ...(typeof f === 'object' ? f : {}) };
            Object.entries(allFilters).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id') {
                    queryParams.append(key, val);
                }
            });
        } else {
            if (page) queryParams.append('page', page);
            if (pageSize) queryParams.append('page_size', pageSize);
            if (search) queryParams.append('search', search);
            if (typeof filters === 'object' && filters !== null) {
                Object.entries(filters).forEach(([key, val]) => {
                    if (val !== undefined && val !== null && val !== '') {
                        queryParams.append(key, val);
                    }
                });
            }
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/industry/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getById: async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/industry/${id}/`, {
                headers: getHeaders(),
            });
            if (response.ok) return await handleApiError(response);
        } catch (_) { }

        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/industry/${id}/get/`, {
                headers: getHeaders(),
            });
            if (response.ok) return await handleApiError(response);
        } catch (_) { }

        // Fallback: search in fetch-all if direct endpoint is not available
        const listData = await industryApi.get({ page: 1, pageSize: 100 });
        const results = listData?.results || (Array.isArray(listData) ? listData : []);
        const item = results.find((r) => String(r.id) === String(id));
        if (item) return item;
        throw new Error(`Industry #${id} not found`);
    },

    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/industry/create/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/industry/${id}/update/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/industry/${id}/delete/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/business_company/industry/${id}/history/`
            : `${API_BASE_URL}/api/business_company/industry/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/industry/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export default industryApi;
