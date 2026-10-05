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

export const salaryStructureApi = {
    /**
     * Fetch utility datasets for cascading dropdowns, lookup tables, and dependency selectors.
     * Supports:
     * - static=true: companies list
     * - company_id + salary_grade=true: salary grades list
     * - company_id + allowance_type=true: allowance types list
     * - company_id + deduction_type=true: deduction types list
     * - company_id + employee=true: employees list
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key;
                queryParams.append(apiKey, val);
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/utils/${queryString}`,
            { headers: getHeaders() }
        );
        const data = await handleApiError(response);

        // Normalize potential backend response keys
        if (data && typeof data === 'object') {
            // When deduction_type is requested, backend might mirror allowance_type or return deduction_type
            if (params.deduction_type && !data.deduction_type && data.allowance_type) {
                data.deduction_type = data.allowance_type;
            }
            // Normalize employee/employees
            if (data.employee && !data.employees) {
                data.employees = data.employee;
            }
        }

        return data;
    },

    /**
     * Fetch paginated salary structures list with active company and criteria filters.
     * Supported filters: is_active, salary_grade_id, salary_type.
     * (No search parameter per backend specification)
     */
    get: async ({
        companyId,
        company_id,
        filters = {},
        page = 1,
        pageSize = 20,
        page_size,
        is_active,
        salary_grade_id,
        salary_type,
        ...rest
    } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id || filters?.company_id || filters?.company;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);

        const resolvedSalaryGradeId = salary_grade_id || filters?.salary_grade_id;
        if (resolvedSalaryGradeId) queryParams.append('salary_grade_id', resolvedSalaryGradeId);

        const resolvedSalaryType = salary_type || filters?.salary_type;
        if (resolvedSalaryType) queryParams.append('salary_type', resolvedSalaryType);

        const resolvedActive = is_active !== undefined ? is_active : filters?.is_active;
        if (resolvedActive !== undefined && resolvedActive !== null && resolvedActive !== '') {
            queryParams.append('is_active', resolvedActive);
        }

        if (page) queryParams.append('page', page);
        const resolvedPageSize = pageSize || page_size || filters?.page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        // Merge any other valid criteria
        const extra = { ...rest, ...filters };
        delete extra.company_id;
        delete extra.companyId;
        delete extra.company;
        delete extra.search;
        delete extra.salary_grade_id;
        delete extra.salary_type;
        delete extra.is_active;
        delete extra.page;
        delete extra.page_size;
        delete extra.pageSize;

        Object.entries(extra).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== '') {
                queryParams.append(k, v);
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single salary structure details by PK.
     */
    getById: async (id, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey =
                    key === 'companyId' || key === 'company'
                        ? 'company_id'
                        : key;
                queryParams.append(apiKey, val);
            }
        });
        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${id}/details/${queryString}`,
            { headers: getHeaders() }
        );

        if (response.status === 404) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/${id}/${queryString}`,
                { headers: getHeaders() }
            );
        }

        if (response.status === 404) {
            const queryWithId = new URLSearchParams(queryParams);
            queryWithId.set('id', id);
            const fallbackRes = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/?${queryWithId.toString()}`,
                { headers: getHeaders() }
            );
            if (fallbackRes.ok) {
                const data = await fallbackRes.json();
                const item =
                    data?.results?.find((r) => String(r.id) === String(id)) ||
                    data?.results?.[0];
                if (item) return item;
            }
        }

        return handleApiError(response);
    },

    /**
     * Create a new salary structure.
     */
    create: async (data) => {
        const payload = {
            company: Number(data.company || data.company_id),
            structure_name: data.structure_name.trim(),
            salary_grade: Number(data.salary_grade),
            base_salary: data.base_salary ? String(data.base_salary).trim() : null,
            hourly_rate: data.hourly_rate ? String(data.hourly_rate).trim() : null,
            allowances: Array.isArray(data.allowances) ? data.allowances : [],
            deductions: Array.isArray(data.deductions) ? data.deductions : [],
            is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
            description: data.description ? data.description.trim() : '',
        };

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing salary structure.
     */
    update: async (pk, data) => {
        const payload = {
            structure_name: data.structure_name.trim(),
            salary_grade: Number(data.salary_grade),
            base_salary: data.base_salary ? String(data.base_salary).trim() : null,
            hourly_rate: data.hourly_rate ? String(data.hourly_rate).trim() : null,
            allowances: Array.isArray(data.allowances) ? data.allowances : [],
            deductions: Array.isArray(data.deductions) ? data.deductions : [],
            is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
            description: data.description !== undefined ? data.description.trim() : '',
        };

        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/update/`,
                {
                    method: 'PUT',
                    headers: getHeaders(),
                    body: JSON.stringify(payload),
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Clone an existing salary structure.
     */
    clone: async (pk, payload = {}) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/clone/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch salary structure financial breakdown simulation.
     * Supports optional params: base_salary, hourly_rate
     */
    getBreakdown: async (pk, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/breakdown/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Validate a salary structure.
     * GET /api/service_payroll/salary-structures/{pk}/validate/
     */
    validate: async (pk) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/validate/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Compare multiple salary structures.
     * POST /api/service_payroll/salary-structures/compare/
     * payload: { structures: [id1, id2, ...], base_salary?: string }
     */
    compare: async (payload) => {
        const body = {
            structures: Array.isArray(payload.structures)
                ? payload.structures.map(Number)
                : [],
        };
        if (payload.base_salary && !isNaN(Number(payload.base_salary))) {
            body.base_salary = String(Number(payload.base_salary));
        }

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/compare/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(body),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch salary structures financial summary and statistics.
     * GET /api/service_payroll/salary-structures/summary/?company_id=...&include_inactive=...
     */
    getSummary: async (params = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedParams =
            typeof params === 'object' && params !== null ? params : { company_id: params };
        const companyId =
            resolvedParams.company_id || resolvedParams.companyId || resolvedParams.company;
        if (companyId) queryParams.append('company_id', companyId);

        if (
            resolvedParams.include_inactive !== undefined &&
            resolvedParams.include_inactive !== null
        ) {
            queryParams.append('include_inactive', String(resolvedParams.include_inactive));
        }

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/summary/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Remove employees from a salary structure.
     * POST /api/service_payroll/salary-structures/{pk}/remove-employees/
     * payload: {
     *   employees: string[],
     *   effective_from?: string,
     *   effective_to?: string | null,
     *   custom_base_salary?: string | number | null,
     *   custom_hourly_rate?: string | number | null,
     *   remarks?: string
     * }
     */
    removeEmployees: async (pk, payload = {}) => {
        const body = {
            employees: Array.isArray(payload.employees)
                ? payload.employees
                : payload.employee
                ? [payload.employee]
                : [],
            effective_from: payload.effective_from || null,
            effective_to: payload.effective_to ?? null,
            custom_base_salary: payload.custom_base_salary ?? null,
            custom_hourly_rate: payload.custom_hourly_rate ?? null,
            remarks: payload.remarks || '',
        };

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/remove-employees/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(body),
            }
        );
        return handleApiError(response);
    },

    /**
     * Assign employees to a salary structure.
     * POST /api/service_payroll/salary-structures/{pk}/assign-employees/
     */
    assignEmployees: async (pk, payload = {}) => {
        const body = {
            employees: Array.isArray(payload.employees)
                ? payload.employees
                : payload.employee
                ? [payload.employee]
                : [],
            effective_from: payload.effective_from || null,
            effective_to: payload.effective_to ?? null,
            custom_base_salary: payload.custom_base_salary ?? null,
            custom_hourly_rate: payload.custom_hourly_rate ?? null,
            remarks: payload.remarks || '',
        };

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/assign-employees/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(body),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of employees assigned to a salary structure.
     * GET /api/service_payroll/salary-structures/{pk}/employees/
     * query params: search, is_active, page, page_size
     */
    getEmployees: async (pk, params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.search) queryParams.append('search', params.search);
        if (params.is_active !== undefined && params.is_active !== null && params.is_active !== '') {
            queryParams.append('is_active', String(params.is_active));
        }
        if (params.page) queryParams.append('page', String(params.page));
        if (params.page_size || params.pageSize) {
            queryParams.append('page_size', String(params.page_size || params.pageSize));
        }

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/employees/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Delete a salary structure.
     */
    delete: async (pk) => {
        let response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );

        if (response.status === 405) {
            response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/${pk}/delete/`,
                {
                    method: 'POST',
                    headers: getHeaders(),
                }
            );
        }

        return handleApiError(response);
    },

    /**
     * Fetch audit log history for a single structure record or entire model.
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/salary-structures/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/salary-structures/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch model-level audit history.
     */
    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-structures/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default salaryStructureApi;
