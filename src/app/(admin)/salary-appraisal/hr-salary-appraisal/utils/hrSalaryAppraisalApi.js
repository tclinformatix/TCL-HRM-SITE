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

/**
 * What is applied and the salary to land on. The API derives change_by / appraisal_type
 * (increment, decrement or no_change) from final_salary against the current salary.
 */
const salaryChangePayload = (data) => {
    const payload = {};
    if (data.action_type) payload.action_type = data.action_type;
    if (data.final_salary !== undefined && data.final_salary !== null && data.final_salary !== '') {
        payload.final_salary = String(parseFloat(data.final_salary).toFixed(2));
    } else if (data.change_by !== undefined && data.change_by !== null && data.change_by !== '') {
        payload.appraisal_type = data.appraisal_type;
        payload.change_by = String(parseFloat(data.change_by).toFixed(2));
    }
    return payload;
};

export const hrSalaryAppraisalApi = {
    /**
     * Fetch utility datasets.
     * GET /api/salary_appraisal/hr-salary-appraisal/utils/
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
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch employee current salary and structure details.
     * GET /api/salary_appraisal/hr-salary-appraisal/current-salary/
     * Supports query params: employee_id, employee, company_id
     */
    getCurrentSalary: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'string' || typeof params === 'number') {
            queryParams.append('employee_id', String(params));
        } else if (params && typeof params === 'object') {
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    queryParams.append(key, String(val));
                }
            });
        }

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/current-salary/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of employee salary appraisal records.
     * GET /api/salary_appraisal/hr-salary-appraisal/fetch/?company_id
     *
     * Filters:
     * - employee_id
     * - action_type (promotion | demotion | salary_change)
     * - appraisal_type (increment | decrement | no_change)
     * - is_applied (true = applied, false = scheduled)
     * - search (name or employee id)
     */
    get: async ({
        companyId,
        company_id,
        page = 1,
        pageSize = 20,
        page_size,
        search = '',
        searchText = '',
        filters = {},
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const effectiveCompanyId = companyId || company_id;
        if (effectiveCompanyId) {
            queryParams.append('company_id', String(effectiveCompanyId));
        }

        const effectivePage = page || rest.page || 1;
        const effectivePageSize = pageSize || page_size || rest.pageSize || 20;
        queryParams.append('page', String(effectivePage));
        queryParams.append('page_size', String(effectivePageSize));

        const effectiveSearch = search || searchText || rest.search;
        if (effectiveSearch && effectiveSearch.trim()) {
            queryParams.append('search', effectiveSearch.trim());
        }

        // Apply filters object
        if (filters && typeof filters === 'object') {
            Object.entries(filters).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    queryParams.append(key, String(val));
                }
            });
        }

        // Apply rest params
        Object.entries(rest).forEach(([key, val]) => {
            if (
                val !== undefined &&
                val !== null &&
                val !== '' &&
                !queryParams.has(key) &&
                !['passAsObject', 'autoFetch', 'errorMessage'].includes(key)
            ) {
                queryParams.append(key, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/fetch/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch details of a single salary appraisal record.
     * GET /api/salary_appraisal/hr-salary-appraisal/{id}/details/
     */
    getDetails: async (id) => {
        if (!id) throw new Error('Appraisal record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new employee salary appraisal record.
     * POST /api/salary_appraisal/hr-salary-appraisal/create/
     */
    create: async (data) => {
        const payload = {
            employee: data.employee || data.employee_id,
            ...salaryChangePayload(data),
            final_designation: Number(data.final_designation),
            final_salary_structure: Number(data.final_salary_structure),
            final_working_location: Number(data.final_working_location),
            final_department: Number(data.final_department),
            effective_from: data.effective_from,
            effective_to: data.effective_to || null,
            exclude: Boolean(data.exclude),
        };

        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing salary appraisal record.
     * PATCH /api/salary_appraisal/hr-salary-appraisal/{pk}/update/
     */
    update: async (id, data) => {
        if (!id) throw new Error('Record ID is required');
        const payload = {
            ...salaryChangePayload(data),
            final_designation: Number(data.final_designation),
            final_salary_structure: Number(data.final_salary_structure),
            final_working_location: Number(data.final_working_location),
            final_department: Number(data.final_department),
            effective_from: data.effective_from,
            effective_to: data.effective_to || null,
            exclude: Boolean(data.exclude),
        };

        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete a salary appraisal record.
     * DELETE /api/salary_appraisal/hr-salary-appraisal/{pk}/delete/
     */
    delete: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Approve salary appraisal record.
     * POST /api/salary_appraisal/hr-salary-appraisal/{pk}/approve/
     */
    approve: async (id, data = {}) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${id}/approve/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Reject salary appraisal record.
     * POST /api/salary_appraisal/hr-salary-appraisal/{pk}/reject/
     */
    reject: async (id, data = {}) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${id}/reject/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit log history for a specific record.
     * GET /api/salary_appraisal/hr-salary-appraisal/{pk}/history/
     */
    getHistory: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${id}/history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch model-wide audit log history.
     * GET /api/salary_appraisal/hr-salary-appraisal/model-history/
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
            `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/model-history/${queryString}`,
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
        return downloadBlobResponse(response, 'employee_salary_appraisal_report.pdf');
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
        return downloadBlobResponse(response, 'employee_salary_appraisal_report.xlsx');
    },
};

export default hrSalaryAppraisalApi;
