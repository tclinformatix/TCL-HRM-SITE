import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const API_BASE_URL = BaseURL;

const getHeaders = (isFormData = false) => {
    const token = secureTokenManager.getToken('access_token');
    const headers = {
        Authorization: `Bearer ${token}`,
    };
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
};

export const employeeInvestmentManagementApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({
        company_id,
        company,
        status,
        fiscal_year,
        employee_id,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        filters = {},
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const mergedFilters = {
            company_id: company_id || company,
            status,
            fiscal_year,
            employee_id,
            search,
            ...filters,
            ...rest,
        };

        if (page) queryParams.append('page', page);
        const resolvedPageSize = pageSize || page_size || mergedFilters.page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        Object.entries(mergedFilters).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '' && k !== 'page' && k !== 'page_size' && k !== 'pageSize') {
                queryParams.append(k, v);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const query = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/${id}/details/${query ? '?' + query : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    update: async (id, payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    cancel: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/${id}/history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getModelHistory: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const query = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-investment-management/model-history/${query ? '?' + query : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};
