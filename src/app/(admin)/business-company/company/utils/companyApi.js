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
        const err = new Error(
            nonFieldMatch
                ? nonFieldMatch[1]
                : typeof message === 'object'
                ? JSON.stringify(message)
                : message
        );
        err.status = response.status;
        err.body = error;
        throw err;
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

const toFormData = (data) => {
    if (data instanceof FormData) return data;
    const formData = new FormData();
    Object.entries(data || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            if (value instanceof File) {
                formData.append(key, value);
            } else if (Array.isArray(value)) {
                // For arrays such as industries: [1, 2]
                value.forEach((item) => {
                    if (item !== undefined && item !== null && item !== '') {
                        formData.append(key, typeof item === 'object' ? item.id || item.value : String(item));
                    }
                });
            } else if (typeof value === 'boolean') {
                formData.append(key, String(value));
            } else if (typeof value === 'number') {
                formData.append(key, String(value));
            } else if (typeof value === 'string') {
                if (value.trim() !== '') {
                    formData.append(key, value.trim());
                }
            }
        }
    });
    return formData;
};

export const companyApi = {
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
        const url = `${API_BASE_URL}/api/business_company/company/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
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
            Object.entries(filters || {}).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id') {
                    queryParams.append(key, val);
                }
            });
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/company/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    getById: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company/${id}/details/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company/create/`;
        const formData = toFormData(data);
        const response = await fetch(url, {
            method: 'POST',
            headers: getAuthOnlyHeaders(),
            body: formData,
        });
        return await handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/business_company/company/${id}/update/`;
        const formData = toFormData(data);
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getAuthOnlyHeaders(),
            body: formData,
        });
        return await handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    getHistory: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company/${id}/history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/company/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },
};

export default companyApi;
