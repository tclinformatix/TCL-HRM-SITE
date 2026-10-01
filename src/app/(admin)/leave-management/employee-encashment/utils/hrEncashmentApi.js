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

export const hrEncashmentApi = {
    /**
     * Fetch static & cascading utility choices (companies, statuses, employees, encashable metrics)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key === 'employeeId'
                        ? 'employee_id'
                        : key;
                queryParams.append(apiKey, val);
            }
        });

        const qs = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/utils/${qs ? '?' + qs : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch specific employee encashable calculation and policy eligibility
     */
    getEncashable: async ({ company_id, employee_id }) => {
        const queryParams = new URLSearchParams();
        queryParams.append('encashable', 'true');
        if (company_id) queryParams.append('company_id', company_id);
        if (employee_id) queryParams.append('employee_id', employee_id);

        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/utils/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of encashment requests across company employees
     */
    get: async ({
        company_id,
        company,
        status,
        employee_id,
        year,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompany = company_id || company;
        if (resolvedCompany) queryParams.append('company_id', resolvedCompany);
        if (status) queryParams.append('status', status);
        if (employee_id) queryParams.append('employee_id', employee_id);
        if (year) queryParams.append('year', year);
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
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch full details for a single encashment request
     */
    getById: async (id, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const query = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/${id}/details/${query ? '?' + query : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new encashment request on behalf of an employee
     */
    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing draft encashment request
     */
    update: async (id, payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );

        if (response.status === 405) {
            const putRes = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/${id}/update/`,
                {
                    method: 'PUT',
                    headers: getHeaders(isFormData),
                    body: isFormData ? payload : JSON.stringify(payload),
                }
            );
            return handleApiError(putRes);
        }

        return handleApiError(response);
    },

    /**
     * Cancel an encashment request
     */
    cancel: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/${id}/cancel/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({}),
            }
        );

        if (response.status === 405) {
            const patchRes = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/${id}/cancel/`,
                {
                    method: 'PATCH',
                    headers: getHeaders(),
                    body: JSON.stringify({}),
                }
            );
            return handleApiError(patchRes);
        }

        return handleApiError(response);
    },

    /**
     * Submit an encashment request for approval
     */
    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({}),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit log history for a specific encashment record
     */
    getHistory: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/${id}/history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch global model audit log history for the encashment management module
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-management/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default hrEncashmentApi;
