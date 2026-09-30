import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const API_BASE_URL = BaseURL;

const getHeaders = (isFormData = false) => {
    const token = secureTokenManager.getToken('access_token');
    const headers = {
        Authorization: `Bearer ${token}`,
    };
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
};

export const employeeDeductionApi = {
    /**
     * Fetch utility datasets for Employee Deductions (companies, employee lookup, deduction types)
     * e.g. static=true
     *      employee=true&company_id=1&employees_page=1
     *      deduction_type=true&company_id=1
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key === 'employeeId'
                        ? 'employee_id'
                        : key === 'deductionTypeId'
                        ? 'deduction_type_id'
                        : key;
                queryParams.append(apiKey, val);
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/utils/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of employee deductions
     */
    get: async ({
        companyId,
        company_id,
        deductionTypeId,
        deduction_type_id,
        is_active,
        search,
        page = 1,
        pageSize = 20,
        page_size,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);

        const resolvedDeductionTypeId = deductionTypeId || deduction_type_id;
        if (resolvedDeductionTypeId) queryParams.append('deduction_type_id', resolvedDeductionTypeId);

        if (is_active !== undefined && is_active !== null && is_active !== '') {
            queryParams.append('is_active', is_active);
        }

        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);

        const resolvedPageSize = pageSize || page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        Object.entries(rest).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, v);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/fetch-all/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch employee deduction details by ID
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create new employee deduction record
     * Payload: { employee, deduction_type, amount, effective_from, effective_to, is_active, remarks }
     */
    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Bulk create employee deductions
     * POST /api/service_payroll/employee-deductions/bulk-create/
     * Payload: { deductions: [ { employee: "EMP001", deduction_type: 3, effective_from: "2026-10-01", amount: 5000 } ] }
     */
    bulkCreate: async (payload) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/bulk-create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update employee deduction record
     * Payload: { employee, deduction_type, amount, effective_from, effective_to, is_active, remarks }
     */
    update: async (id, payload) => {
        const isFormData = payload instanceof FormData;
        const bodyContent = isFormData ? payload : JSON.stringify(payload);

        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: bodyContent,
            }
        );

        // Fallback to PUT if PATCH returns 405 Method Not Allowed
        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-deductions/${id}/update/`,
                {
                    method: 'PUT',
                    headers: getHeaders(isFormData),
                    body: bodyContent,
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Delete employee deduction record
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch record history or model history
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/employee-deductions/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/employee-deductions/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch model audit history
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-deductions/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default employeeDeductionApi;

/**
 * Bulk upload client (shared bulk engine: Excel / CSV / JSON templates, async
 * validation, commit, history) for employee deductions.
 */
export const employeeDeductionBulkApi = createBulkApi('/api/service_payroll/employee-deductions/bulk', BaseURL);
