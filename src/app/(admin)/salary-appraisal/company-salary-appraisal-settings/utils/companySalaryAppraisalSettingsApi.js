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

export const MONTH_OPTIONS = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
];

export const getMonthName = (monthNum) => {
    if (!monthNum) return '—';
    const num = Number(monthNum);
    const found = MONTH_OPTIONS.find((m) => m.value === num);
    return found ? found.label : `Month ${monthNum}`;
};

export const formatEmployeeFullName = (emp) => {
    if (!emp) return '';
    const parts = [
        emp.employee_first_name || emp.first_name,
        emp.employee_middle_name || emp.middle_name,
        emp.employee_last_name || emp.last_name,
    ].filter(Boolean);
    const joined = parts.join(' ').trim();
    return joined || emp.employee_full_name || emp.full_name || emp.name || emp.employee_id || '';
};

export const companySalaryAppraisalSettingsApi = {
    /**
     * Fetch utils dataset.
     * GET /api/salary_appraisal/company-salary-appraisal-settings/utils/
     *
     * Params:
     * - static=true -> returns { companies: [{ id, name, short_name }] }
     * - employee=true, company_id=1, employees_page=1, search="..." -> returns { employees: { count, next, results: [...] } }
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                let apiKey = key;
                if (key === 'companyId' || key === 'company') {
                    apiKey = 'company_id';
                } else if (key === 'page') {
                    apiKey = 'employees_page';
                } else if (key === 'search' || key === 'query') {
                    apiKey = 'employee_search';
                }
                queryParams.append(apiKey, String(val));
            }
        });

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/utils/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated company salary appraisal settings list.
     * GET /api/salary_appraisal/company-salary-appraisal-settings/fetch/
     */
    get: async ({
        page = 1,
        pageSize = 20,
        page_size,
        search = '',
        companyId,
        company_id,
        company,
        filters = {},
    } = {}) => {
        const queryParams = new URLSearchParams();

        const activePage = page || 1;
        const activePageSize = pageSize || page_size || 20;

        if (activePage) queryParams.append('page', String(activePage));
        if (activePageSize) queryParams.append('page_size', String(activePageSize));

        const activeSearch = search || filters.search || '';
        if (activeSearch) queryParams.append('search', String(activeSearch));

        const activeCompany = companyId || company_id || company || filters.company_id || filters.company;
        if (activeCompany) queryParams.append('company_id', String(activeCompany));

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/fetch/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single company salary appraisal setting details.
     * GET /api/salary_appraisal/company-salary-appraisal-settings/{pk}/details/
     */
    getById: async (id) => {
        if (!id) throw new Error('Setting ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create company salary appraisal setting.
     * POST /api/salary_appraisal/company-salary-appraisal-settings/create/
     * Payload: { company: 1, policy: "5.00", date: 1, month: 7, skip_employees: ["TCL10005"] }
     */
    create: async (data) => {
        const payload = {
            company: Number(data.company),
            policy: String(data.policy),
            date: Number(data.date),
            month: Number(data.month),
            skip_employees: Array.isArray(data.skip_employees) ? data.skip_employees : [],
        };

        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update company salary appraisal setting.
     * PUT/PATCH /api/salary_appraisal/company-salary-appraisal-settings/{pk}/update/
     * Payload: { policy: "5.00", date: 1, month: 7, skip_employees: ["AL001"] }
     */
    update: async (id, data) => {
        if (!id) throw new Error('Setting ID is required');
        const payload = {
            policy: String(data.policy),
            date: Number(data.date),
            month: Number(data.month),
            skip_employees: Array.isArray(data.skip_employees) ? data.skip_employees : [],
        };

        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete company salary appraisal setting.
     * DELETE /api/salary_appraisal/company-salary-appraisal-settings/{pk}/delete/
     */
    delete: async (id) => {
        if (!id) throw new Error('Setting ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit log history for a specific record.
     * GET /api/salary_appraisal/company-salary-appraisal-settings/{pk}/history/
     */
    getHistory: async (id) => {
        if (!id) throw new Error('Setting ID is required');
        const response = await fetch(
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/${id}/history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch model-wide audit log history.
     * GET /api/salary_appraisal/company-salary-appraisal-settings/model-history/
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
            `${API_BASE_URL}/api/salary_appraisal/company-salary-appraisal-settings/model-history/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default companySalaryAppraisalSettingsApi;
