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

export const leavePolicyApi = {
    /**
     * Fetch utility dropdown options (companies, etc.)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/leave-policies/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of leave policies
     */
    get: async (companyId, page = 1, pageSize = 20, search = '', filters = {}) => {
        let paramsObj = {};
        if (typeof companyId === 'object' && companyId !== null) {
            paramsObj = companyId;
        } else {
            paramsObj = {
                company_id: companyId,
                page,
                page_size: pageSize,
                search,
                ...filters,
            };
        }

        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const k = key === 'companyId' ? 'company_id' : (key === 'pageSize' ? 'page_size' : key);
                queryParams.append(k, value);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/leave-policies/fetch/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch single leave policy detail
     */
    getById: async (id) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-policies/${id}/detail/`,
            { headers: getHeaders() }
        );
        if (!response.ok && response.status === 404) {
            response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-policies/${id}/`,
                { headers: getHeaders() }
            );
        }
        return handleApiError(response);
    },

    /**
     * Create a new leave policy
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-policies/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing leave policy
     */
    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-policies/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete a leave policy
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-policies/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Record History & Model History audit logs
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_leave_management/leave-policies/${id}/history/`
            : `${API_BASE_URL}/api/service_leave_management/leave-policies/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export default leavePolicyApi;
