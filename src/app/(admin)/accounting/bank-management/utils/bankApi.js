import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

/** Authenticated JSON headers (same pattern as reportApi / accountApi). */
const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

/** Normalize responses; throw a readable error on non-2xx. */
const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        throw new Error(error.error || error.detail || 'API request failed');
    }
    return response.json();
};

/** Drop empty params so we never send `status=undefined`. */
const buildQuery = (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    return qs.toString();
};

// ==================== BANK MANAGEMENT ====================
//
// IMPORTANT — company scoping: the bank endpoints filter `Bank.company` (the
// CompanyModelSnapShot **UUID `id`/PK**), so always pass the company's `id`
// (NOT its reference_id). The companies list below returns that `id`.

export const bankApi = {
    // ---- Lookups (custom utils endpoints) -----------------
    /** Get utility dropdown options for the bank page. */
    getBankUtils: async (companyId = '') => {
        const query = buildQuery({ company_id: companyId });
        const response = await fetch(`${API_BASE_URL}/api/accounting/bank/utils/?${query}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /** Get utility dropdown options for the bank accounts page. */
    getBankAccountUtils: async (companyId = '') => {
        const query = buildQuery({ company_id: companyId });
        const response = await fetch(`${API_BASE_URL}/api/accounting/bank-account/utils/?${query}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /** Companies the user can act on (fallback lookup). */
    getCompanies: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal-entries/utils/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /** Currencies configured for a company → { company_currency: [...] }. Pass the company UUID id. */
    getCompanyCurrencies: async (companyId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/accounting-utils/journal-entries/utils/?company_id=${companyId}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    // ---- Bank master ----------------------------------------------------------
    banks: {
        fetch: async ({ company, status, page, pageSize, search } = {}) => {
            const query = buildQuery({
 company_id: company,
status,
page,
page_size: pageSize,
search 
});
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank/fetch/?${query}`, { headers: getHeaders() });
            return handleApiError(response);
        },
        get: async (id) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank/${id}/get/`, { headers: getHeaders() });
            return handleApiError(response);
        },
        create: async (data) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank/create/`, {
                method: 'POST',
headers: getHeaders(),
body: JSON.stringify(data),
            });
            return handleApiError(response);
        },
        update: async (id, data) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank/${id}/update/`, {
                method: 'PATCH',
headers: getHeaders(),
body: JSON.stringify(data),
            });
            return handleApiError(response);
        },
        getHistory: async (id) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank/${id}/get-bank-history/`, { headers: getHeaders() });
            return handleApiError(response);
        },
        getModelHistory: async () => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank/get-bank-model-history/`, { headers: getHeaders() });
            return handleApiError(response);
        },
    },

    // ---- Bank branches (list + create only; backend has no update/delete) -----
    branches: {
        fetchByBank: async (bankId) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-branch/fetch/?${buildQuery({ bank: bankId })}`, {
                headers: getHeaders(),
            });
            return handleApiError(response);
        },
        create: async (data) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-branch/create/`, {
                method: 'POST',
headers: getHeaders(),
body: JSON.stringify(data),
            });
            return handleApiError(response);
        },
    },

    // ---- Bank accounts --------------------------------------------------------
    accounts: {
        fetch: async ({ company, bank, status, page, pageSize, search } = {}) => {
            const query = buildQuery({
 company_id: company,
bank,
status,
page,
page_size: pageSize,
search 
});
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-account/fetch/?${query}`, { headers: getHeaders() });
            return handleApiError(response);
        },
        get: async (id) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-account/${id}/get/`, { headers: getHeaders() });
            return handleApiError(response);
        },
        create: async (data) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-account/create/`, {
                method: 'POST',
headers: getHeaders(),
body: JSON.stringify(data),
            });
            return handleApiError(response);
        },
        update: async (id, data) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-account/${id}/update/`, {
                method: 'PATCH',
headers: getHeaders(),
body: JSON.stringify(data),
            });
            return handleApiError(response);
        },
        changeStatus: async (id, { status, note } = {}) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-account/${id}/change-status/`, {
                method: 'POST',
headers: getHeaders(),
body: JSON.stringify({
 status,
note 
}),
            });
            return handleApiError(response);
        },
        glBalance: async (id, asOf) => {
            const response = await fetch(
                `${API_BASE_URL}/api/accounting/bank-account/${id}/gl-balance/?${buildQuery({ as_of: asOf })}`,
                { headers: getHeaders() }
            );
            return handleApiError(response);
        },
        statusHistory: async (id) => {
            const response = await fetch(`${API_BASE_URL}/api/accounting/bank-account/${id}/status-history/`, { headers: getHeaders() });
            return handleApiError(response);
        },
    },
};
