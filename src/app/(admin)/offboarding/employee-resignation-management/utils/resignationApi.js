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

export const resignationApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' || key === 'company' ? 'company_id' : key === 'employeeId' ? 'employee_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({
        companyId,
        company_id,
        status,
        employeeId,
        employee_id,
        notice_period_type,
        search,
        page = 1,
        pageSize = 10,
        page_size,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);
        if (status) queryParams.append('status', status);
        const resolvedEmployeeId = employeeId || employee_id;
        if (resolvedEmployeeId) queryParams.append('employee_id', resolvedEmployeeId);
        if (notice_period_type) queryParams.append('notice_period_type', notice_period_type);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        const resolvedPageSize = pageSize || page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        Object.entries(rest).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, v);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' || key === 'company' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });
        const query = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/${id}/details/${query ? '?' + query : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/create/`,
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
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/${id}/update/`,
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
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/employee-resignation-management/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/employee-resignation-management/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-resignation-management/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};
