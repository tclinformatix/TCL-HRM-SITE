import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import downloadBlobResponse from '@/utils/downloadBlob';

const API_BASE_URL = BaseURL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

export const earlyPayoutApi = {
    /**
     * Cascading utility dropdown options:
     * - static: true -> { companies, status }
     * - company_id, payroll_run: true -> { payroll_run: { count, results } }
     * - company_id, payroll_run_id, employee: true -> { employee: { count, results } }
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Paginated list fetch with search & filters.
     */
    get: async ({
        companyId,
        company_id,
        payroll_run_id,
        employee_id,
        status,
        search,
        page = 1,
        pageSize = 10,
        page_size,
    }) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);
        if (payroll_run_id) queryParams.append('payroll_run_id', payroll_run_id);
        if (employee_id) queryParams.append('employee_id', employee_id);
        if (status) queryParams.append('status', status);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        const resolvedPageSize = pageSize || page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/fetch-all/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Single record detail with payroll breakdown and signatory history.
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/${id}/fetch/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create new early payout request.
     * Payload: { employee: "<employee_id>", payroll_run: <id>, reason: "", remarks: "" }
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update editable early payout request.
     * Payload: { reason: "", remarks: "" }
     */
    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete early payout request.
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Submit request for signatory approval.
     */
    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Mark early payout request as paid.
     */
    markAsPaid: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/${id}/mark-as-paid/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({}),
            }
        );
        return handleApiError(response);
    },

    /**
     * Download application document as PDF.
     */
    downloadPdf: async (id, filename = `early_payout_${id}.pdf`) => {
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/${id}/application/pdf/`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        );
        return downloadBlobResponse(response, filename);
    },

    /**
     * Audit log history.
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/payroll-payment-collection/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export default earlyPayoutApi;
