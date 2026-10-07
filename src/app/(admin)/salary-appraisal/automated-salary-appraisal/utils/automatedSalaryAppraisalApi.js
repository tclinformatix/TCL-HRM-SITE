import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import downloadBlobResponse from '@/utils/downloadBlob';

const API_BASE_URL = BaseURL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json',
    };
};

export const automatedSalaryAppraisalApi = {
    /**
     * Fetch utility datasets for companies and cascading dropdowns.
     * GET /api/salary_appraisal/company-salary-appraisal/utils/
     *
     * Supports:
     * - static=true -> returns { companies, appraisal_types, approval_status }
     * - employee=true, company_id=1, employee_search, employees_page
     * - designation=true, company_id=1, designation_search, designations_page
     * - salary_structure=true, company_id=1, salary_structure_search, salary_structure_page
     * - location=true, company_id=1, location_search, locations_page
     * - department=true, company_id=1, department_search, departments_page
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of automated salary appraisal records.
     * GET /api/salary_appraisal/company-salary-appraisal/fetch/?company_id=...
     *
     * Supports filters:
     * - company_id, employee_id, appraisal_type, approval_status, search, page, page_size
     */
    get: async (params = {}) => {
        const queryParams = new URLSearchParams();
        const serializableParams = typeof params === 'object' && params !== null ? params : {};

        Object.entries(serializableParams).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/fetch/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single automated salary appraisal record details.
     * GET /api/salary_appraisal/company-salary-appraisal/{pk}/details/
     */
    getDetails: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Approve automated salary appraisal with custom transition payload.
     * POST /api/salary_appraisal/company-salary-appraisal/{pk}/approve/
     *
     * Payload:
     * {
     *   "change_by": "8.00",
     *   "final_designation": 4,
     *   "final_salary_structure": 2,
     *   "final_working_location": 3,
     *   "final_department": 7
     * }
     */
    approve: async (id, data = {}) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${id}/approve/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Reject automated salary appraisal.
     * POST /api/salary_appraisal/company-salary-appraisal/{pk}/reject/
     */
    reject: async (id, data = {}) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${id}/reject/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete automated salary appraisal.
     * DELETE /api/salary_appraisal/company-salary-appraisal/{pk}/delete/
     */
    delete: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit log history for a specific record.
     * GET /api/salary_appraisal/company-salary-appraisal/{pk}/history/
     */
    getHistory: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/${id}/history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch module audit history log (auditViewModel).
     * Note: Endpoint matches backend schema: /model-histroy/
     * GET /api/salary_appraisal/company-salary-appraisal/model-histroy/
     */
    getModelHistory: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal/model-history/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Export PDF report (List Page only).
     * GET /api/salary_appraisal/generate-report/export-pdf/
     */
    exportPdf: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/generate-report/export-pdf/${queryString}`,
            {
                headers: {
                    Authorization: `Bearer ${secureTokenManager.getToken('access_token') || ''}`,
                },
            }
        );
        return downloadBlobResponse(response, 'automated_salary_appraisal_report.pdf');
    },

    /**
     * Export Excel report (List Page only).
     * GET /api/salary_appraisal/generate-report/export-excel/
     */
    exportExcel: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/generate-report/export-excel/${queryString}`,
            {
                headers: {
                    Authorization: `Bearer ${secureTokenManager.getToken('access_token') || ''}`,
                },
            }
        );
        return downloadBlobResponse(response, 'automated_salary_appraisal_report.xlsx');
    },
};

export default automatedSalaryAppraisalApi;
