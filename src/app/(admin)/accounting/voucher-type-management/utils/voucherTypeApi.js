import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        throw new Error(error.error || error.detail || 'API request failed');
    }
    return response.json();
};

// ==================== UTILITIES ====================

export const utilsApi = {
    getJournalUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal/utils/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getCompanyCurrencies: async (companyId) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal/utils/?company_id=${companyId}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

// ==================== JOURNAL ====================

export const voucherTypeApi = {
    getAll: async (companyId = null, pageSize = 20, page = 1, search = '') => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.set('company_id', companyId);
        if (pageSize) queryParams.set('page_size', String(pageSize));
        if (page) queryParams.set('page', String(page));
        if (search) queryParams.set('search', search);
        const url = `${API_BASE_URL}/api/accounting/journal/fetch-journals/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/accounting/journal/${id}/get-journal-history/`
            : `${API_BASE_URL}/api/accounting/journal/get-journal-model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal/create-journal/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal/${id}/update-journal/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    // console.logs removed
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/journal/${id}/delete-journal/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};
