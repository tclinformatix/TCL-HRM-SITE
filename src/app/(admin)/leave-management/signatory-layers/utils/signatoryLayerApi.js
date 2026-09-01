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

export const signatoryLayerApi = {
    /**
     * Fetch utility dropdown options (companies, leave policies, locations, departments, employees)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/utils/${
            queryParams.toString() ? '?' + queryParams.toString() : ''
        }`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of signatory layers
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

        const url = `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/fetch/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch single signatory layer detail
     */
    getById: async (id) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/detail/`,
            { headers: getHeaders() }
        );
        if (!response.ok && response.status === 404) {
            response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/`,
                { headers: getHeaders() }
            );
        }
        return handleApiError(response);
    },

    /**
     * Create a new signatory layer
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing signatory layer
     */
    update: async (id, data) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        if (!response.ok && (response.status === 405 || response.status === 404)) {
            response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/update/`,
                {
                    method: 'PUT',
                    headers: getHeaders(),
                    body: JSON.stringify(data),
                }
            );
        }
        return handleApiError(response);
    },

    /**
     * Delete a signatory layer
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/delete/`,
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
            ? `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/history/`
            : `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export default signatoryLayerApi;
