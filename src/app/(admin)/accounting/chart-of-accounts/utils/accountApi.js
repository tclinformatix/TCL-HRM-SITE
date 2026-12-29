import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { downloadBlobResponse } from '@/utils/downloadBlob';

const API_BASE_URL = ERP_BASE_URL;

/** Opened through the PDF preview proxy, which allows this exact route. */
export const COA_PDF_PATH = '/api/accounting/account/export/pdf/';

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
     * Get all accounts (full tree, non-lazy). Kept as a fallback only.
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
     * Lazy load: get only the root accounts (top of every tree).
     * Returns { mother_coa: [...], entity_coa: { <reference_id>: [...] } },
     * each node carrying a `has_children` flag.
     */
    getRoots: async (companyId = null, extraFilters = {}) => {
        const params = new URLSearchParams({ lazy: 'true' });
        if (companyId) params.set('company_uuid', companyId);
        Object.entries(extraFilters).forEach(([k, v]) => params.set(k, String(v)));
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/account/get-accounts/?${params.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Get expanded accounts: get all accounts recursively in a single call.
     */
    getExpandedAll: async (companyId = null, extraFilters = {}) => {
        const params = new URLSearchParams({ expand_all: 'true' });
        if (companyId) params.set('company_uuid', companyId);
        Object.entries(extraFilters).forEach(([k, v]) => params.set(k, String(v)));
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/account/get-accounts/?${params.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Lazy load: get the direct children of a node. Returns a flat array.
     */
    getChildren: async (companyId, parentId, extraFilters = {}) => {
        const params = new URLSearchParams({ lazy: 'true', parent_id: parentId });
        if (companyId) params.set('company_uuid', companyId);
        Object.entries(extraFilters).forEach(([k, v]) => params.set(k, String(v)));
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/account/get-accounts/?${params.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Server-side search. Returns a flat array of matches plus their ancestors,
     * each match flagged with `is_match`, so the tree can expand to reveal them.
     */
    searchAccounts: async (companyId, q) => {
        const params = new URLSearchParams({ q });
        if (companyId) params.set('company_uuid', companyId);
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/account/search-accounts/?${params.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Get utility information (companies, account types, etc.)
     * @param {string} companyId - Optional company ID to get COA type info
     */
    getUtils: async (companyId = null) => {
        const url = companyId
            ? `${API_BASE_URL}/api/accounting/accounting-utils/account/utils/?company_uuid=${companyId}`
            : `${API_BASE_URL}/api/accounting/accounting-utils/account/utils/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get COA Entity IDs based on entity type
     * @param {string} companyId - Company ID
     * @param {string} entityType - COA Entity Type (e.g., 'branch', 'department', etc.)
     */
    getCoaEntityIds: async (companyId, entityType) => {
        const url = `${API_BASE_URL}/api/accounting/account/get-entity/?company_uuid=${companyId}&entity_type=${entityType}`;
        const response = await fetch(url, {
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
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/${id}/update-account/`, {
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
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/${id}/delete-account/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get account history
     */
    getHistory: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/${id}/get-account-history/`, {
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
     * Download the filtered chart of accounts.
     * @param {'excel'|'json'} format
     * @param {string} query - company_id, account_type, show_inactive, search
     */
    downloadExport: async (format, query) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/account/export/${format}/?${query}`, {
            headers: getHeaders(),
        });
        return downloadBlobResponse(response, `chart-of-accounts.${format === 'excel' ? 'xlsx' : 'json'}`);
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
};