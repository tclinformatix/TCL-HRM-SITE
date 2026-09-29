import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { downloadBlobResponse } from '@/utils/downloadBlob';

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

export const employeeBenefitApi = {
    /**
     * Fetch utility datasets for Employee Benefits (companies, employee lookup, allowance types)
     * e.g. static=true
     *      employee=true&company_id=1&employees_page=1
     *      allowance_type=true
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
                        : key === 'allowanceTypeId'
                        ? 'allowance_type_id'
                        : key;
                queryParams.append(apiKey, val);
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/utils/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of employee allowances / benefits
     */
    get: async ({
        companyId,
        company_id,
        allowanceTypeId,
        allowance_type_id,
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

        const resolvedAllowanceTypeId = allowanceTypeId || allowance_type_id;
        if (resolvedAllowanceTypeId) queryParams.append('allowance_type_id', resolvedAllowanceTypeId);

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
            `${API_BASE_URL}/api/service_payroll/employee-allowances/fetch-all/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch employee benefit details by ID
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create new employee benefit record
     * Payload: { employee, allowance_type, amount, effective_from, effective_to, is_active, remarks }
     */
    create: async (payload) => {
        const isFormData = payload instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? payload : JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Bulk create employee benefits
     * POST /api/service_payroll/employee-allowances/bulk-create/
     * Payload: { allowances: [ { employee: "EMP001", allowance_type: 3, effective_from: "2026-10-01", amount: 5000 } ] }
     */
    bulkCreate: async (payload) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/bulk-create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Download Excel template for bulk upload
     * GET /api/service_payroll/employee-allowances/download-template/
     */
    downloadTemplate: async (companyId = null) => {
        const query = companyId ? `?company_id=${companyId}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/download-template/${query}`,
            { headers: getHeaders() }
        );
        return downloadBlobResponse(response, 'employee-benefit-template.xlsx');
    },

    /**
     * Bulk create employee benefits from Excel file
     * POST /api/service_payroll/employee-allowances/bulk-create-from-excel/
     * Form-data: { file: File, company_id: string }
     */
    bulkCreateFromExcel: async (companyId, file) => {
        const formData = new FormData();
        formData.append('file', file);
        if (companyId) {
            formData.append('company_id', String(companyId));
        }
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/bulk-create-from-excel/`,
            {
                method: 'POST',
                headers: getHeaders(true),
                body: formData,
            }
        );
        return handleApiError(response);
    },

    /**
     * Update employee benefit record
     * Payload: { allowance_type, amount, effective_from, effective_to, is_active, remarks }
     */
    update: async (id, payload) => {
        const isFormData = payload instanceof FormData;
        const bodyContent = isFormData ? payload : JSON.stringify(payload);
        
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: bodyContent,
            }
        );

        // Fallback to PUT if PATCH returns 405 Method Not Allowed
        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/employee-allowances/${id}/update/`,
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
     * Delete employee benefit record
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/${id}/delete/`,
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
            ? `${API_BASE_URL}/api/service_payroll/employee-allowances/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/employee-allowances/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch model audit history
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/employee-allowances/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export const employeeAllowanceApi = employeeBenefitApi;
export default employeeBenefitApi;
