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
     * Step 1: Fetch companies
     * /api/service_leave_management/leave-signatory-layers/fetch-companies/?page=...&page_size=...&search=...
     */
    fetchCompanies: async (params = {}) => {
        let paramsObj = typeof params === 'object' && params !== null ? params : {};
        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const k = key === 'pageSize' ? 'page_size' : key;
                queryParams.append(k, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/fetch-companies/${
            queryParams.toString() ? '?' + queryParams.toString() : ''
        }`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Step 2: Fetch locations for a company
     * /api/service_leave_management/leave-signatory-layers/fetch-locations/?company_id=...&page=...&page_size=...&search=...
     */
    fetchLocations: async (params = {}) => {
        let paramsObj = typeof params === 'object' && params !== null ? params : {};
        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const k = key === 'companyId' ? 'company_id' : key === 'pageSize' ? 'page_size' : key;
                queryParams.append(k, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/fetch-locations/${
            queryParams.toString() ? '?' + queryParams.toString() : ''
        }`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Step 3: Fetch leave types for a company & location
     * /api/service_leave_management/leave-signatory-layers/fetch-leave-types/?company_id=...&location_id=...&page=...&page_size=...&search=...
     */
    fetchLeaveTypes: async (params = {}) => {
        let paramsObj = typeof params === 'object' && params !== null ? params : {};
        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const k =
                    key === 'companyId'
                        ? 'company_id'
                        : key === 'locationId'
                        ? 'location_id'
                        : key === 'pageSize'
                        ? 'page_size'
                        : key;
                queryParams.append(k, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/fetch-leave-types/${
            queryParams.toString() ? '?' + queryParams.toString() : ''
        }`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Step 4: Fetch signatories for company, location, and policy
     * /api/service_leave_management/leave-signatory-layers/fetch/?company_id&location_id&policy_id&department_id&search
     */
    fetchSignatories: async (params = {}) => {
        let paramsObj = typeof params === 'object' && params !== null ? params : {};
        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const k =
                    key === 'companyId'
                        ? 'company_id'
                        : key === 'locationId'
                        ? 'location_id'
                        : key === 'policyId'
                        ? 'policy_id'
                        : key === 'departmentId'
                        ? 'department_id'
                        : key === 'pageSize'
                        ? 'page_size'
                        : key;
                queryParams.append(k, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/fetch/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Alias get to fetchSignatories
     */
    get: async (...args) => {
        if (args.length === 1 && typeof args[0] === 'object') {
            return signatoryLayerApi.fetchSignatories(args[0]);
        }
        const [companyId, page = 1, pageSize = 20, search = '', filters = {}] = args;
        return signatoryLayerApi.fetchSignatories({
            company_id: companyId,
            page,
            page_size: pageSize,
            search,
            ...filters,
        });
    },

    /**
     * Fetch utility dropdown options (companies, leave policies, locations, departments, employees)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId'
                        ? 'company_id'
                        : key === 'locationId'
                        ? 'location_id'
                        : key === 'departmentSearch'
                        ? 'department_search'
                        : key;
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
     * Bulk create signatory layers
     * POST /api/service_leave_management/leave-signatory-layers/bulk-create/
     */
    bulkCreate: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/bulk-create/`,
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
        let response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        if (!response.ok && (response.status === 404 || response.status === 405)) {
            response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/leave-signatory-layers/${id}/`,
                {
                    method: 'DELETE',
                    headers: getHeaders(),
                }
            );
        }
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
