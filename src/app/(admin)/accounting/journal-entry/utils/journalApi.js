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

// ==================== UTILITIES ====================

export const utilsApi = {
    /**
     * Get journal entry utilities (statuses, companies, etc.)
     */
    getJournalUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal-entries/utils/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get company-specific data (journals, periods, currencies)
     */
    getCompanyCurrencies: async (companyId) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal-entries/utils/?company_id=${companyId}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

// ============================ Journal Entry ====================================

export const journalEntryApi = {
    /**
     * Get all journal entries
     */
    getAll: async (companyId, params = {}) => {
        params = params || {};
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (params.search) queryParams.append('search', params.search);
        if (params.journal_id) queryParams.append('journal_id', params.journal_id);
        if (params.status) queryParams.append('status', params.status);
        if (params.pageNo && params.pageNo != 0) queryParams.append('page', params.pageNo)
        if (params.start_date) queryParams.append('start_date', params.start_date);
        if (params.end_date) queryParams.append('end_date', params.end_date);

        const url = `${API_BASE_URL}/api/accounting/journal-entry/fetch-journal-entries/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get single journal entry
     */
    get: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/fetch-journal-entry/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * 
     * @param {*} id 
     * @returns 
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/accounting/journal-entry/${id}/fetch-journal-entry-history/`
            : `${API_BASE_URL}/api/accounting/journal-entry/fetch-journal-entry-model-history/`;

        const respo = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(respo);
    },

    /**
     * Get journal lines for a specific entry
     */
    getLines: async (entryId) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${entryId}/fetch-journal-lines/`, {
            headers: getHeaders(),
        });
        const data = await handleApiError(response);
        return data.lines || [];
    },

    /**
     * Create journal entry
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/create-journal-entry/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update journal entry
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/update-journal-entry/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete journal entry
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/delete-journal-entry/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Post journal entry (change status from DRAFT to POSTED)
     */
    submitJournal: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/submit-journal-entry/`, {
            method: 'POST',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Resubmit journal entry (after rejection, change status back to POSTED)
     * @param {*} id 
     * @returns 
     */
    resubmit: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/resubmit-journal-entry/`, {
            method: 'POST',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Reverse journal entry
     */
    reverse: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/reverse-journal-entry/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    archive: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/archive-journal-entry/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },
};

// ==================== JOURNAL LINE ====================

export const journalLineApi = {
    /**
     * Add line to journal entry
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/add-journal-line/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update journal line
     */
    update: async (lineId, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${lineId}/update-journal-line/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete journal line
     */
    delete: async (lineId) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${lineId}/delete-journal-line/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * 
     * @param {*} compId 
     * @returns 
     */
    getUtils: async (compId) => {
        const respo = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal-lines/utils?company_id=${compId}`, {
            headers: getHeaders()
        });
        return handleApiError(respo);
    },

    /**
     * 
     * @param {*} journalId 
     * @returns 
     */
    getLineTemplatesXlsx: async (journalId) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/download-journal-line-template/?journal_entry_id=${journalId}`, {
            headers: getHeaders(),
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
            throw new Error(error.error || error.detail || 'Failed to download template');
        }
        return response.blob();   // ← was handleApiError(response) which called .json()
    }
};