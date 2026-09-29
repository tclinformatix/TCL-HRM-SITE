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

export const terminationApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key === 'employeeId'
                            ? 'employee_id'
                            : key === 'terminationPolicy'
                                ? 'termination_policy'
                                : key;
                queryParams.append(apiKey, val);
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/utils/${queryString ? '?' + queryString : ''}`,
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
        termination_type,
        termination_reason,
        notice_period_type,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        filters = {},
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id || filters?.company_id || filters?.company;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);

        const resolvedStatus = status || filters?.status;
        if (resolvedStatus) queryParams.append('status', resolvedStatus);

        const resolvedEmployeeId = employeeId || employee_id || filters?.employee_id;
        if (resolvedEmployeeId) queryParams.append('employee_id', resolvedEmployeeId);

        const resolvedTerminationType = termination_type || filters?.termination_type;
        if (resolvedTerminationType) queryParams.append('termination_type', resolvedTerminationType);

        const resolvedTerminationReason = termination_reason || filters?.termination_reason;
        if (resolvedTerminationReason) queryParams.append('termination_reason', resolvedTerminationReason);

        const resolvedNoticePeriodType = notice_period_type || filters?.notice_period_type;
        if (resolvedNoticePeriodType) queryParams.append('notice_period_type', resolvedNoticePeriodType);

        const resolvedSearch = search || filters?.search;
        if (resolvedSearch) queryParams.append('search', resolvedSearch);

        if (page) queryParams.append('page', page);
        const resolvedPageSize = pageSize || page_size || filters?.page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        Object.entries(rest).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, v);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/create/`,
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
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/${id}/update/`,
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
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/employee-termination-management/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/employee-termination-management/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-termination-management/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default terminationApi;
