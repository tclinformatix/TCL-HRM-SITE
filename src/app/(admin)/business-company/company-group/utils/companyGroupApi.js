import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import {
    getCountryOptions,
    getCountryName,
    getCountryFlag,
    getCityOptions,
} from '@/utils/geoData';

const API_BASE_URL = BaseURL;

export { getCountryOptions, getCountryName, getCountryFlag, getCityOptions };


const getJsonHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const getAuthOnlyHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
    };
};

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

/** `clearEmpty` (updates only): send empty strings so an optional field can be cleared. */
const toFormData = (data, { clearEmpty = false } = {}) => {
    if (data instanceof FormData) return data;
    const formData = new FormData();
    Object.entries(data || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            if (value instanceof File) {
                formData.append(key, value);
            } else if (typeof value === 'string') {
                if (value.trim() !== '' || clearEmpty) {
                    formData.append(key, value.trim());
                }
            } else if (typeof value === 'number' || typeof value === 'boolean') {
                formData.append(key, String(value));
            }
        }
    });
    return formData;
};

export const companyGroupApi = {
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
        const url = `${API_BASE_URL}/api/business_company/company-group/utils/${queryString ? `?${queryString}` : ''}`;
        try {
            const response = await fetch(url, { headers: getJsonHeaders() });
            if (response.ok) return await handleApiError(response);
        } catch (_) {}
        return { countries: getCountryOptions() };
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
        const url = `${API_BASE_URL}/api/business_company/company-group/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/${id}/detail/`, {
            headers: getJsonHeaders(),
        });
        return handleApiError(response);
    },

    create: async (data) => {
        const body = toFormData(data);
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/create/`, {
            method: 'POST',
            headers: getAuthOnlyHeaders(),
            body,
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const body = toFormData(data, { clearEmpty: true });
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/${id}/update/`, {
            method: 'PATCH',
            headers: getAuthOnlyHeaders(),
            body,
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/business_company/company-group/${id}/delete/`, {
            method: 'DELETE',
            headers: getJsonHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/business_company/company-group/${id}/history/`
            : `${API_BASE_URL}/api/business_company/company-group/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/company-group/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return handleApiError(response);
    },
};

export default companyGroupApi;
