import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

const getJsonHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const message = error.error || error.detail || error.message || 'API request failed';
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

export const companyDepartmentApi = {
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
        const url = `${API_BASE_URL}/api/business_company/company-department/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    get: async (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
        const queryParams = new URLSearchParams();

        if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
            const { companyId, company_id, company, page: p, pageSize: ps, page_size, search: s, filters: f = {}, ...rest } = compIdOrParams;
            const cid = companyId || company_id || company;
            if (cid && cid !== 'global') {
                queryParams.append('company_id', cid);
            }
            if (p || page) queryParams.append('page', p || page);
            if (ps || page_size || pageSize) queryParams.append('page_size', ps || page_size || pageSize);
            if (s || search) queryParams.append('search', s || search);

            const allFilters = { ...rest, ...(typeof f === 'object' ? f : {}) };
            Object.entries(allFilters).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id' && key !== 'company') {
                    queryParams.append(key, val);
                }
            });
        } else {
            if (compIdOrParams && compIdOrParams !== 'global') {
                queryParams.append('company_id', compIdOrParams);
            }
            if (page) queryParams.append('page', page);
            if (pageSize) queryParams.append('page_size', pageSize);
            if (search) queryParams.append('search', search);
            Object.entries(filters || {}).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id' && key !== 'company') {
                    queryParams.append(key, val);
                }
            });
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/company-department/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    getById: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/${id}/details/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    bulkCreate: async (departments) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/bulk-create/`;
        const payload = Array.isArray(departments) ? { departments } : departments;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(payload),
        });
        return await handleApiError(response);
    },

    assignEmployee: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/assign-employee/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    bulkAssignEmployees: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/bulk-assign/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    getHistory: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-department/${id}/history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/company-department/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },
};

export default companyDepartmentApi;
