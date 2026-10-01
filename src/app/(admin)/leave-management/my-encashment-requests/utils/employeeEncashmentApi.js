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

export const employeeEncashmentApi = {
    /**
     * Fetch static utility choices (statuses, companies, etc.)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });

        const qs = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/utils/${qs ? '?' + qs : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch employee encashable calculation and policy eligibility
     */
    getEncashable: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/utils/?encashable=true`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of encashment requests for current employee
     */
    get: async ({
        status,
        year,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        if (status) queryParams.append('status', status);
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
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch full details for a single encashment request
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new encashment request
     */
    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/create/`,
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
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );

        if (response.status === 405) {
            const putRes = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/${id}/update/`,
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
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/${id}/cancel/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({}),
            }
        );

        if (response.status === 405) {
            const patchRes = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/${id}/cancel/`,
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
            `${API_BASE_URL}/api/service_leave_management/leave-encashment-requests/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({}),
            }
        );
        return handleApiError(response);
    },
};

export default employeeEncashmentApi;
