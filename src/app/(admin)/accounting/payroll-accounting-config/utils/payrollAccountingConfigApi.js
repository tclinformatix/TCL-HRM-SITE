import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        throw new Error(error.error || error.detail || error.message || 'API request failed');
    }
    if (response.status === 204 || response.headers.get('content-length') === '0') return null;
    return response.json();
};

const BASE = `${ERP_BASE_URL}/api/accounting/payroll-accounting-config`;

/**
 * Payroll Accounting Config — the GL accounts every payroll voucher is built from.
 *
 * ERP-side, so it goes to ERP_BASE_URL rather than the HRM API this app usually talks to.
 * The company here is the ERP company uuid, which is what `utils` returns alongside the
 * account and journal lists.
 */
export const payrollAccountingConfigApi = {
    /** Companies, accounts, journals, bank accounts and cost centres for the dropdowns. */
    getUtils: async (params = {}) => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') query.append(key, value);
        });
        const response = await fetch(`${BASE}/utils/?${query.toString()}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getConfig: async (companyId) => {
        const response = await fetch(`${BASE}/get-config/?company_id=${companyId}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Readiness: what is still missing, and which employees have no cost centre.
     *
     * The same answer HRM's preflight gets, so the config screen and the payroll screen
     * cannot disagree about whether a company can post.
     */
    getConfigStatus: async (companyId) => {
        const response = await fetch(`${BASE}/config-status/?company_id=${companyId}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    setConfig: async (payload) => {
        const response = await fetch(`${BASE}/set-config/`, {
            method: 'POST', headers: getHeaders(), body: JSON.stringify(payload),
        });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(
            `${BASE}/get-payroll-accounting-config-model-history/`, { headers: getHeaders() },
        );
        return handleApiError(response);
    },

    getHistory: async (id) => {
        const response = await fetch(
            `${BASE}/${id}/get-payroll-accounting-config-history/`, { headers: getHeaders() },
        );
        return handleApiError(response);
    },
};
