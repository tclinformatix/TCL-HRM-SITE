import BaseURL from '@/components/utils/BaseURL';
import { getHeaders, handleApiError } from '@/utils/api';

const API_BASE_URL = BaseURL;

export const employeeSalaryAdvanceRequestApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/fetch-employee-utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({ companyId, status, start_date, end_date, search, page = 1, pageSize = 10 } = {}) => {
        const queryParams = new URLSearchParams();
        if (status) queryParams.append('status', status);
        if (start_date) queryParams.append('start_date', start_date);
        if (end_date) queryParams.append('end_date', end_date);
        if (companyId) queryParams.append('company_id', companyId);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', String(page));
        if (pageSize) queryParams.append('page_size', String(pageSize));

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/fetch-employee-salary-advance/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/${id}/fetch_advance/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/${id}/update/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },
    // `salary-advances/employee/...`, not `salary-advances/...`: the latter is
    // the admin route, guarded by `salary-advance-management`, so an employee
    // submitting their own advance got a 403 from their own request page.
    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * The whole picture for the signed-in employee in one call — see
     * employeeLoanApi.getPortfolio. Drives /salary/my-advances.
     */
    /**
     * The two caps on an advance against `recoveryStartPeriod` — basic salary and the
     * period's projected net pay — with the projection they come from.
     */
    getAdvanceHeadroom: async ({ recoveryStartPeriod, excludeAdvance } = {}) => {
        const queryParams = new URLSearchParams();
        queryParams.append('recovery_start_period', recoveryStartPeriod);
        if (excludeAdvance) queryParams.append('exclude_advance', excludeAdvance);
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/advance-headroom/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getPortfolio: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee/my-portfolio/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};
