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

export const workingLocationTransferRequestApi = {
    /**
     * Fetch utility metadata such as companies, statuses, and locations.
     * Examples:
     * - getUtils({ static: 'true' }) -> { companies: [...], status: {...} }
     * - getUtils({ location: 'true', company_id: 1, locations_page: 1 }) -> { locations: { count, next, results } }
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key === 'locationsPage' || key === 'page'
                        ? 'locations_page'
                        : key;
                queryParams.append(apiKey, String(val));
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/utils/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of working location transfer requests.
     */
    get: async ({
        status,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        if (status) queryParams.append('status', status);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', String(page));
        const resolvedPageSize = pageSize || page_size;
        if (resolvedPageSize) queryParams.append('page_size', String(resolvedPageSize));

        Object.entries(rest).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, String(v));
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single request details by ID.
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new working location transfer request.
     * Payload: { transferred_location, reason, transfer_date }
     */
    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing working location transfer request.
     * Payload: { transferred_location, reason, transfer_date }
     */
    update: async (id, payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Cancel a working location transfer request.
     */
    cancel: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Submit a working location transfer request for approval.
     */
    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete a working location transfer request.
     */
    delete: async (id) => {
        let response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        if (response.status === 404 || response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/${id}/`,
                {
                    method: 'DELETE',
                    headers: getHeaders(),
                }
            );
        }
        return handleApiError(response);
    },

    /**
     * Helper to fetch single page of locations for a specific company.
     */
    getLocations: async (companyId, page = 1) => {
        const queryParams = new URLSearchParams();
        queryParams.append('location', 'true');
        if (companyId) queryParams.append('company_id', String(companyId));
        if (page) queryParams.append('locations_page', String(page));

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/utils/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Helper to fetch all paginated locations for a specific company.
     */
    getAllLocations: async (companyId) => {
        try {
            let allLocations = [];
            let currentPage = 1;
            let hasMore = true;

            while (hasMore && currentPage <= 10) {
                const res = await workingLocationTransferRequestApi.getLocations(companyId, currentPage);
                const locData = res?.locations;
                const items = locData?.results || (Array.isArray(locData) ? locData : []);
                allLocations = [...allLocations, ...items];
                if (locData?.next && items.length > 0) {
                    currentPage += 1;
                } else {
                    hasMore = false;
                }
            }
            return allLocations;
        } catch (err) {
            console.error('[workingLocationTransferRequestApi] Failed to fetch all locations:', err);
            return [];
        }
    },

    /**
     * Audit history for record or model.
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/employee-working-location-transfer-requests/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default workingLocationTransferRequestApi;
