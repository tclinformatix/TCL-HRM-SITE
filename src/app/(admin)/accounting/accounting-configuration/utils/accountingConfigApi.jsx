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
        const err = new Error(error.error || error.detail || 'API request failed');
        err.status = response.status;
        throw err;
    }
    return response.json();
};

// ==================== UTILITY ====================

export const accountingUtilityApi = {
    /**
     * Get utility information (companies, etc.)
     */
    getUtils: async (companyId = null) => {
        const url = companyId
            ? `${API_BASE_URL}/api/accounting/accounting-utils/accounting-configuration/utils/?company_id=${companyId}`
            : `${API_BASE_URL}/api/accounting/accounting-utils/accounting-configuration/utils/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

// ==================== ACCOUNTING CONFIGURATION ====================

export const accountingConfigApi = {
    /**
     * Get all accounting configurations
     */
    getConfigs: async (companyId) => {
        const url = `${API_BASE_URL}/api/accounting/configuration/get-configs/?company_id=${companyId}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id? `${API_BASE_URL}/api/accounting/configuration/${id}/get-company-accounting-configuration-history/`
                        :`${API_BASE_URL}/api/accounting/configuration/get-company-accounting-configuration-model-history/`;
        
        const response = await fetch(url, {
            headers: getHeaders(),
        });

        return handleApiError(response);
    },

    /**
     * Get single accounting configuration
     */
    getConfig: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/configuration/${id}/get-config/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create accounting configuration
     */
    createConfig: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/configuration/create-config/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update accounting configuration
     */
    updateConfig: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/configuration/update-config/${id}/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete accounting configuration
     */
    deleteConfig: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/configuration/${id}/delete-config/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

// ==================== CURRENCY ====================

export const currencyApi = {
    /**
     * Get all currencies
     */
    getAll: async (companyId = null, pageSize = 20, page = 1) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.set('company_id', companyId);
        if (pageSize) queryParams.set('page_size', String(pageSize));
        if (page) queryParams.set('page', String(page));
        const url = `${API_BASE_URL}/api/accounting/currencies/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    // Get History for Audit View
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/accounting/currencies/get-currency-history/${id}/`
            : `${API_BASE_URL}/api/accounting/currencies/get-currency-model-history/`;
        
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create currency
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/currencies/create-currency/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update currency
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/currencies/update-currency/${id}/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete currency
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/currencies/delete-currency/${id}/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

};

// ==================== FX RATE ====================

export const fxRateApi = {
    /**
     * Get all FX rates
     */
    getAll: async (companyId = null, pageSize = 20, page = 1) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.set('company_id', companyId);
        if (pageSize) queryParams.set('page_size', String(pageSize));
        if (page) queryParams.set('page', String(page));
        const url = `${API_BASE_URL}/api/accounting/fx-rate/get-fxrates/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get single FX rate
     */
    get: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fx-rate/${id}/get-fxrate/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create FX rate
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fx-rate/create-fxrate/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update FX rate
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fx-rate/update-fxrate/${id}/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete FX rate
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fx-rate/${id}/delete-fxrate/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    // Get History for Audit View
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/accounting/fx-rate/${id}/get-fxrate-history/`
            : `${API_BASE_URL}/api/accounting/fx-rate/get-fxrate-model-history/`;
        
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

// ==================== FISCAL YEAR ====================

export const fiscalYearApi = {
    /**
     * Get all fiscal years
     */
    getAll: async (companyId = null, pageSize = 20, page = 1) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.set('company_id', companyId);
        if (pageSize) queryParams.set('page_size', String(pageSize));
        if (page) queryParams.set('page', String(page));
        const url = `${API_BASE_URL}/api/accounting/fiscal-year/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get utility information (companies, etc.)
     */
    getUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-year/utils/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create fiscal year
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-year/create-fiscal-year/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update fiscal year
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-year/update-fiscal-year/${id}/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete fiscal year
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-year/delete-fiscal-year/${id}/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get model history
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/accounting/fiscal-year/get-fiscal-year-history/${id}/`
            : `${API_BASE_URL}/api/accounting/fiscal-year/get-fiscal-year-model-history/`;
        
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

// ==================== FISCAL PERIOD ====================

export const fiscalPeriodApi = {
    /**
     * Get all fiscal periods
     */
    getAll: async (companyId = null, pageSize = 20, page = 1) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.set('company_id', companyId);
        if (pageSize) queryParams.set('page_size', String(pageSize));
        if (page) queryParams.set('page', String(page));
        const url = `${API_BASE_URL}/api/accounting/fiscal-period/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get utility information
     */
    getUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-period/get-fiscal-year-model-history/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create fiscal period
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-period/create-fiscal-period/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update fiscal period
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-period/update-fiscal-period/${id}/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete fiscal period
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-period/delete-fiscal-period/${id}/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get fiscal period history
     */
    getHistory: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-period/get-fiscal-period-history/${id}/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get model history
     */
    getModelHistory: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/fiscal-period/get-fiscal-period-model-history/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get model history
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/accounting/fiscal-period/get-fiscal-period-history/${id}/`
            : `${API_BASE_URL}/api/accounting/fiscal-period/get-fiscal-period-model-history/`;
        
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};