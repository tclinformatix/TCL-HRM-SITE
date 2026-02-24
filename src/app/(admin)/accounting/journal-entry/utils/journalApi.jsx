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

// ==================== JOURNAL ====================

// export const journalApi = {
//     /**
//      * Get all journals
//      */
//     getAll: async () => {
//         const response = await fetch(`${API_BASE_URL}/api/accounting/journal/fetch-journals/`, {
//             headers: getHeaders(),
//         });
//         return handleApiError(response);
//     },

//     /**
//      * Create journal
//      */
//     create: async (data) => {
//         const response = await fetch(`${API_BASE_URL}/api/accounting/journal/create-journal/`, {
//             method: 'POST',
//             headers: getHeaders(),
//             body: JSON.stringify(data),
//         });
//         return handleApiError(response);
//     },

//     /**
//      * Update journal
//      */
//     update: async (id, data) => {
//         const response = await fetch(`${API_BASE_URL}/api/accounting/journal/${id}/update-journal/`, {
//             method: 'PUT',
//             headers: getHeaders(),
//             body: JSON.stringify(data),
//         });
//         return handleApiError(response);
//     },

//     /**
//      * Delete journal
//      */
//     delete: async (id) => {
//         console.log('Deleting journal with ID:', id);
//         const response = await fetch(`${API_BASE_URL}/api/accounting/journal/${id}/delete-journal/`, {
//             method: 'DELETE',
//             headers: getHeaders(),
//         });
//         console.log('Delete response:', response);
//         return handleApiError(response);
//     },
// };

// ==================== JOURNAL ENTRY ====================

export const journalEntryApi = {
    /**
     * Get all journal entries
     */
    getAll: async (companyId, params = {},) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId)
        if (params.search && params.search != '') queryParams.append('search', params.search);
        if (params.journal_id) queryParams.append('journal_id', params.journal_id);
        if (params.status) queryParams.append('status', params.status);
        if (params.pageNo && params.pageNo != 0) queryParams.append('page', params.pageNo)
        if (params.date_from) queryParams.append('date_from', params.date_from);
        if (params.date_to) queryParams.append('date_to', params.date_to);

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
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/fetch-journal-entries/?journal_id=${id}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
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
            method: 'PUT',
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
    post: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal-entry/${id}/post-journal-entry/`, {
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
            method: 'POST',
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
            method: 'PUT',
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
};