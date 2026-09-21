import { secureTokenManager } from '@/utils/secureTokenManager';
import BaseURL from '@/components/utils/BaseURL';

const getJsonHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const API_BASE_URL = BaseURL;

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

export const companyDepartmentTypeApi = {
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
        const url = `${API_BASE_URL}/api/business_company/company-department-type/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    get: async (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
        const queryParams = new URLSearchParams();

        if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
            const { companyId, company_id, company, page: p, pageSize: ps, search: s, filters: f = {}, ...rest } = compIdOrParams;
            const targetCompany = companyId || company_id || company;
            if (targetCompany) queryParams.append('company_id', targetCompany);
            if (p) queryParams.append('page', p);
            if (ps) queryParams.append('page_size', ps);
            if (s) queryParams.append('search', s);

            const allFilters = { ...rest, ...(typeof f === 'object' ? f : {}) };
            Object.entries(allFilters).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id' && key !== 'company') {
                    queryParams.append(key, val);
                }
            });
        } else {
            if (compIdOrParams) queryParams.append('company_id', compIdOrParams);
            if (page) queryParams.append('page', page);
            if (pageSize) queryParams.append('page_size', pageSize);
            if (search) queryParams.append('search', search);
            if (typeof filters === 'object' && filters !== null) {
                Object.entries(filters).forEach(([key, val]) => {
                    if (val !== undefined && val !== null && val !== '' && key !== 'company_id' && key !== 'company') {
                        queryParams.append(key, val);
                    }
                });
            }
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/company-department-type/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    getById: async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department-type/${id}/`, {
                headers: getJsonHeaders(),
            });
            if (response.ok) return await handleApiError(response);
        } catch (_) { }

        // Fallback search
        const listData = await companyDepartmentTypeApi.get({ page: 1, pageSize: 100 });
        const results = listData?.results || (Array.isArray(listData) ? listData : []);
        const item = results.find((r) => String(r.id) === String(id));
        if (item) return item;
        throw new Error(`Department Type #${id} not found`);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-department-type/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/business_company/company-department-type/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-department-type/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    getHistory: async (id) => {
        const url = id
            ? `${API_BASE_URL}/api/business_company/company-department-type/${id}/history/`
            : `${API_BASE_URL}/api/business_company/company-department-type/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/company-department-type/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },
};

export default companyDepartmentTypeApi;
