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

export const leaveBalanceApi = {
    /**
     * Fetch utility dropdown options (companies, leave policies, employees)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''
            }`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of employee leave balances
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
                const k =
                    key === 'companyId'
                        ? 'company_id'
                        : key === 'pageSize'
                            ? 'page_size'
                            : key;
                queryParams.append(k, value);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/fetch/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch single leave balance detail
     */
    getById: async (id) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/${id}/detail/`,
            { headers: getHeaders() }
        );
        if (!response.ok && response.status === 404) {
            response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/${id}/`,
                { headers: getHeaders() }
            );
        }
        return handleApiError(response);
    },

    /**
     * Create a new employee leave balance
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing leave balance
     */
    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete a leave balance
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Carry forward an individual employee leave balance
     */
    carryForward: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/${id}/carry-forward/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Bulk carry forward employee leave balances
     */
    bulkCarryForward: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/bulk-carry-forward/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Record History & Model History audit logs
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/${id}/history/`
            : `${API_BASE_URL}/api/service_leave_management/employee-leave-balances/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export default leaveBalanceApi;
