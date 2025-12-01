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
        throw new Error(error.error || error.detail || 'API request failed');
    }
    return response.json();
};

// ==================== ACCOUNT (CHART OF ACCOUNTS) ====================

export const accountApi = {
    /**
     * Get all accounts
     */
    getAll: async (companyId = null) => {
        const url = companyId
            ? `${API_BASE_URL}/api/accounting/account/get-accounts/?company_uuid=${companyId}`
            : `${API_BASE_URL}/api/accounting/account/get-accounts/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get utility information (companies, account types, etc.)
     */
    getUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/account/utils/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create account
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/create-account/`, {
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
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/update-account/${id}/`, {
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
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/delete-account/${id}/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get account history
     */
    getHistory: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/get-account-history/${id}/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get model history
     */
    getModelHistory: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/get-account-model-history/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Sync Chart of Accounts
     */
    syncCOA: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/sync-coa/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Get auto-generated account code
     */
    getGeneratedCode: async (companyId, parentId = null) => {
        const url = parentId
            ? `${API_BASE_URL}/api/accounting/account/generate-code/?company_uuid=${companyId}&parent_id=${parentId}`
            : `${API_BASE_URL}/api/accounting/account/generate-code/?company_uuid=${companyId}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};