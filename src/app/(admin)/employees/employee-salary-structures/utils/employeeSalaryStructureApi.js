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

export const employeeSalaryStructureApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({
        company_id,
        company,
        salary_structure_id,
        employee_id,
        is_active,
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
            salary_structure_id,
            employee_id,
            is_active,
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
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/fetch-all/?${queryParams.toString()}`,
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
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/${id}/details/${query ? '?' + query : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/create/`,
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
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/${id}/history/`,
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
            `${API_BASE_URL}/api/service_payroll/employee-salary-structures/model-history/${query ? '?' + query : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};
