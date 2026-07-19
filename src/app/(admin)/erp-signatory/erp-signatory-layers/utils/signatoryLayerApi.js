import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

/**
 * Get authorization headers
 */
const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

/**
 * Handle API errors
 */
const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        console.error(error);
        throw new Error(error.error || error.detail || 'API request failed');
    }
    return response.json();
};

export const signatoryLayerApi = {
    getLayers: async (id, page = 1, pageSize = 20, search = "") => {
        let url = `${API_BASE_URL}/api/system-manager/signatory-layer/fetch-erp-signatory-layers/?engine_pk=${id}&page=${page}&page_size=${pageSize}`;
        if (search) {
            url += `&search=${encodeURIComponent(search)}`;
        }
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get details by id
     */
    getDetailsById: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Record History
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer-history/`
            : `${API_BASE_URL}/api/system-manager/signatory-layer/get-erp-signatory-layer-model-history/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        const paramObj = typeof params === "object" && params !== null ? params : { company_id: params };
        Object.entries(paramObj).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                queryParams.append(key, String(value));
            }
        });
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/system-manager/signatory-utils/signatory-layer/${queryString ? `?${queryString}` : ""}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create account
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/create-erp-signatory-layer/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update account
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/update-erp-signatory-layer/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete account
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/delete-erp-signatory-layer/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};
