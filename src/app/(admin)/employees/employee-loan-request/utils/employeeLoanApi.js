import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const API_BASE_URL = BaseURL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

export const employeeLoanApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({ companyId, status, employeeId, loan_type_id, start_date, end_date, startDate, endDate, search, page = 1, pageSize = 10 }) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (status) queryParams.append('status', status);
        if (employeeId) queryParams.append('employee_id', employeeId);
        if (loan_type_id) queryParams.append('loan_type_id', loan_type_id);
        const resolvedStartDate = start_date || startDate;
        const resolvedEndDate = end_date || endDate;
        if (resolvedStartDate) queryParams.append('start_date', resolvedStartDate);
        if (resolvedEndDate) queryParams.append('end_date', resolvedEndDate);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/fetch-employee-loan/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/${id}/details/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * The borrower's own amortization table — same payload the management
     * endpoint returns, behind the same ownership check as `getById`. Empty for
     * any loan disbursed with interest switched off, which is the default.
     */
    getInstallmentSchedule: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/${id}/installment-schedule/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * The whole picture for the signed-in borrower in one call: lifetime
     * summary, active loans each with their repayment schedule, what is still
     * awaiting approval, settled history, and the deduction due next period.
     * Drives /loan/my-loans.
     */
    getPortfolio: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/my-portfolio/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/create/`,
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
            `${API_BASE_URL}/api/service_payroll/loan/employee/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/loan/employee/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/loan/employee/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    submitApproval: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getSuggestiveRecovery: async (loanType) => {
        const queryParams = new URLSearchParams({
            loan_type: loanType.toString()
        });
        const url = `${API_BASE_URL}/api/service_payroll/loan/employee/suggestive-recovery/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};
