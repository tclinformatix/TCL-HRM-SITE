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

export const signatoryEngineApi = {
    getData: async (companyId, id = null, page_size = 20, page = 1, search = undefined, content_type = undefined) => {
        if (id) {
            const url = `${API_BASE_URL}/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine/?company_id=${companyId}`;
            const response = await fetch(url, {
                headers: getHeaders(),
            });
            return handleApiError(response);
        } else {
            const params = new URLSearchParams({
                company_id: companyId,
                page_size: String(page_size),
                page: String(page),
            });
            if (search) params.append('search', search);
            if (content_type) params.append('task_content_type', String(content_type));
            const url = `${API_BASE_URL}/api/system-manager/signatory-engine/fetch-erp-signatory-engine/?${params.toString()}`;
            const response = await fetch(url, {
                headers: getHeaders(),
            });
            return handleApiError(response);
        }
    },

    /**
     * Modal / Record History 
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine-history`
            : `${API_BASE_URL}/api/system-manager/signatory-engine/get-erp-signatory-engine-model-history/`;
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
        const url = `${API_BASE_URL}/api/system-manager/signatory-utils/engine/${queryString ? `?${queryString}` : ""}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create account
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-engine/create-erp-signatory-engine/`, {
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
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-engine/${id}/update-erp-signatory-engine/`, {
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
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-engine/${id}/delete-erp-signatory-engine/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};
