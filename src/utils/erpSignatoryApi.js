import { ERP_BASE_URL } from '@/components/BaseURL';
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

// ==================== Signatory Engine ====================

export const signatoryEngineApi = {
    getData: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine/`
            : `${API_BASE_URL}/api/system-manager/signatory-engine/fetch-erp-signatory-engine/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * 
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

    /**
     * 
     * Get Utils
     */
    getUtils: async ()=> {
        const response = fetch(`${API_BASE_URL}/api/system-manager/signatory-utils/engine`,
            {headers: getHeaders(),}
        );
        return response;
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
}

// ==================== Signatory Layers ====================
export const signatoryLayerApi = {

}

// ==================== Signatory Utils =====================

export const signatoryUtilsApi = {
    getUtils: async ()=>{
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-utils/engine`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    }
}