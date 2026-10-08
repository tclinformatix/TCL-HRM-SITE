import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const API_BASE_URL = BaseURL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: token ? `Bearer ${token}` : '',
        'Content-Type': 'application/json',
    };
};

export const salaryIncrementManagementApi = {
    /**
     * Fetch utils dataset.
     * GET /api/salary_appraisal/salary-increment-management/utils/
     *
     * Params supported:
     * - static=true -> returns { companies: [...], status: { draft: "Draft", ... } }
     * - employee=true, company_id=1, employees_page=1, employee_search="..."
     * - designation=true, company_id=1, designations_page=1, designation_search="..."
     * - salary_structure=true, company_id=1, salary_structure_page=1, salary_structure_search="..."
     * - location=true, company_id=1, locations_page=1, location_search="..."
     * - department=true, company_id=1, departments_page=1, department_search="..."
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
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch employee current salary and structure details.
     * GET /api/salary_appraisal/salary-increment-management/current-salary/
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
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/current-salary/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of salary increment records.
     * GET /api/salary_appraisal/salary-increment-management/fetch/?company_id
     *
     * Query params:
     * - company_id (mandatory)
     * - status
     * - employee_id
     * - search
     * - page
     * - page_size
     */
    get: async ({
        page = 1,
        pageSize = 20,
        page_size,
        status,
        employee_id,
        employee,
        search,
        companyId,
        company_id,
        company,
    } = {}) => {
        const queryParams = new URLSearchParams();
        const effectivePageSize = pageSize || page_size || 20;
        queryParams.append('page', String(page || 1));
        queryParams.append('page_size', String(effectivePageSize));

        const effectiveCompany = companyId || company_id || company;
        if (effectiveCompany) {
            queryParams.append('company_id', String(effectiveCompany));
        }

        if (status) {
            queryParams.append('status', String(status));
        }

        const effectiveEmployee = employee_id || employee;
        if (effectiveEmployee) {
            queryParams.append('employee_id', String(effectiveEmployee));
        }

        if (search && String(search).trim()) {
            queryParams.append('search', String(search).trim());
        }

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/fetch/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch details for a specific salary increment record.
     * GET /api/salary_appraisal/salary-increment-management/{id}/details/
     */
    getById: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new salary increment record.
     * POST /api/salary_appraisal/salary-increment-management/create/
     */
    create: async (data) => {
        const payload = {
            employee: String(data.employee),
            increment_percentage: String(parseFloat(data.increment_percentage || 0).toFixed(2)),
            final_designation: Number(data.final_designation),
            final_salary_structure: Number(data.final_salary_structure),
            final_working_location: Number(data.final_working_location),
            final_department: Number(data.final_department),
            effective_from: data.effective_from,
            remarks: data.remarks || '',
        };
        if (data.effective_to) {
            payload.effective_to = data.effective_to;
        }

        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing salary increment record.
     * PATCH /api/salary_appraisal/salary-increment-management/{pk}/update/
     */
    update: async (id, data) => {
        if (!id) throw new Error('Record ID is required');
        const payload = {
            increment_percentage: String(parseFloat(data.increment_percentage || 0).toFixed(2)),
            final_designation: Number(data.final_designation),
            final_salary_structure: Number(data.final_salary_structure),
            final_working_location: Number(data.final_working_location),
            final_department: Number(data.final_department),
            effective_from: data.effective_from,
            ...(data.effective_to !== undefined ? { effective_to: data.effective_to } : {}),
            ...(data.remarks !== undefined ? { remarks: data.remarks || '' } : {}),
        };

        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Cancel salary increment record.
     * PATCH /api/salary_appraisal/salary-increment-management/{pk}/cancel/
     */
    cancel: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Submit salary increment record for approval.
     * POST /api/salary_appraisal/salary-increment-management/{pk}/submit/
     */
    submit: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch record audit history.
     * GET /api/salary_appraisal/salary-increment-management/{pk}/history/
     */
    getHistory: async (id) => {
        if (!id) throw new Error('Record ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/${id}/history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch module-level model audit history.
     * GET /api/salary_appraisal/salary-increment-management/model-history/
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/salary-increment-management/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default salaryIncrementManagementApi;
