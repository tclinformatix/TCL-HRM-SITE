import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import downloadBlobResponse from '@/utils/downloadBlob';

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

export const myLeaveRequestApi = {
    /**
     * Fetch utility metadata (companies, status list, leave policies)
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
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of leave requests
     */
    get: async ({
        companyId,
        leave_policy_id,
        status,
        start_date,
        end_date,
        search,
        page = 1,
        pageSize = 20,
    } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (leave_policy_id) queryParams.append('leave_policy_id', leave_policy_id);
        if (status) queryParams.append('status', status);
        if (start_date) queryParams.append('start_date', start_date);
        if (end_date) queryParams.append('end_date', end_date);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new leave request
     */
    create: async (data) => {
        const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? data : JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Cancel an existing pending leave request
     */
    cancel: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single leave request detail
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/${id}/detail/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing leave request
     */
    update: async (id, data) => {
        const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? data : JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete leave request (if in draft/allowed)
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/${id}/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch leave policy breakdown for the employee
     */
    getLeavePolicyBreakdown: async ({ leave_policy_id, company_id, leave_policy, year } = {}) => {
        const queryParams = new URLSearchParams();
        const policyId = leave_policy_id || leave_policy;
        if (policyId) {
            queryParams.append('leave_policy_id', policyId);
            queryParams.append('leave_policy', policyId);
        }
        if (company_id) queryParams.append('company_id', company_id);
        // The balance is kept per year; ask for the year the request falls in so
        // the figures shown match what the create/update API validates against.
        if (year) queryParams.append('year', year);

        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/leave-policy-breakdown/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Preview what a leave over this date range would charge, per balance year.
     *
     * Balances are held per year and are never pooled, so a request crossing a
     * year boundary has to be checked against each year it touches. The server
     * answers with the same evaluator that validates the create/update call, so
     * what is shown and what is enforced cannot disagree.
     */
    getLeaveRequestPreview: async ({ leave_policy_id, leave_start_date, leave_end_date, leave_request_id, company_id } = {}) => {
        const queryParams = new URLSearchParams();
        if (leave_policy_id) queryParams.append('leave_policy_id', leave_policy_id);
        if (leave_start_date) queryParams.append('leave_start_date', leave_start_date);
        if (leave_end_date) queryParams.append('leave_end_date', leave_end_date);
        // Editing: drop the request's own days from its pending totals.
        if (leave_request_id) queryParams.append('leave_request_id', leave_request_id);
        if (company_id) queryParams.append('company_id', company_id);

        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/leave-request-preview/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch leave balance summary for an employee
     */
    getLeaveBalance: async ({ year, company_id } = {}) => {
        const queryParams = new URLSearchParams();
        if (year) queryParams.append('year', year);
        if (company_id) queryParams.append('company_id', company_id);

        const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/leave-balance/${queryString}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Export individual leave request document (PDF)
     */
    exportPdf: async (id) => {
        const token = secureTokenManager.getToken('access_token');
        const headers = {
            Authorization: `Bearer ${token}`,
        };
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/employee-leave-request/${id}/export/`,
            { headers }
        );
        return downloadBlobResponse(response, `leave_request_${id}.pdf`);
    },

    export: async (id) => {
        return myLeaveRequestApi.exportPdf(id);
    },
};

export default myLeaveRequestApi;
