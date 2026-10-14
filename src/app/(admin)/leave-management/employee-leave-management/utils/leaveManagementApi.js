import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import { getDownloadFilename, downloadBlobResponse } from '@/utils/downloadBlob';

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

export const leaveManagementApi = {
    /**
     * Fetch utility dropdown options (companies, status, employees, locations, leave policies)
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/leave-management/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch paginated list of leave requests
     */
    get: async (companyId, page = 1, pageSize = 20, search = '', filters = {}) => {
        let paramsObj = {};
        if (typeof companyId === 'object' && companyId !== null) {
            paramsObj = companyId;
        } else {
            paramsObj = {
                company_id: companyId,
                page,
                page_size: pageSize,
                search,
                ...filters,
            };
        }

        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const k = key === 'companyId' ? 'company_id' : (key === 'pageSize' ? 'page_size' : key);
                queryParams.append(k, value);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/leave-management/fetch/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch eligible leave policies for creating a leave request
     */
    getEligibleLeavePolicies: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : (key === 'employeeId' ? 'employee_id' : key);
                queryParams.append(apiKey, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_leave_management/leave-management/eligible-leave-policies/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch leave policy breakdown for an employee
     */
    getLeavePolicyBreakdown: async ({ leave_policy_id, employee_id, company_id, year } = {}) => {
        const queryParams = new URLSearchParams();
        if (leave_policy_id) queryParams.append('leave_policy_id', leave_policy_id);
        if (employee_id) queryParams.append('employee_id', employee_id);
        if (company_id) queryParams.append('company_id', company_id);
        // The balance is kept per year; ask for the year the request falls in so
        // the figures shown match what the create/update API validates against.
        if (year) queryParams.append('year', year);

        const url = `${API_BASE_URL}/api/service_leave_management/leave-management/leave-policy-breakdown/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Preview what a leave over this date range would charge, per balance year.
     * See the self-service equivalent: cross-year requests are validated per year.
     */
    getLeaveRequestPreview: async ({ leave_policy_id, employee_id, leave_start_date, leave_end_date, leave_request_id, company_id } = {}) => {
        const queryParams = new URLSearchParams();
        if (leave_policy_id) queryParams.append('leave_policy_id', leave_policy_id);
        if (employee_id) queryParams.append('employee_id', employee_id);
        if (leave_start_date) queryParams.append('leave_start_date', leave_start_date);
        if (leave_end_date) queryParams.append('leave_end_date', leave_end_date);
        if (leave_request_id) queryParams.append('leave_request_id', leave_request_id);
        if (company_id) queryParams.append('company_id', company_id);

        const url = `${API_BASE_URL}/api/service_leave_management/leave-management/leave-request-preview/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Create a new leave request (accepts JSON or FormData)
     */
    create: async (data) => {
        const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/create/`,
            {
                method: 'POST',
                headers: getHeaders(isFormData),
                body: isFormData ? data : JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch single leave request detail
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/detail/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch the employee's other leave requests (excluding this one), paginated and filtered by year
     */
    getLeaveHistory: async (id, { year, page = 1, pageSize = 10 } = {}) => {
        const queryParams = new URLSearchParams();
        if (year) queryParams.append('year', year);
        queryParams.append('page', page);
        queryParams.append('page_size', pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/leave-history/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch current-year availability for each active leave type the employee holds
     */
    getLeaveAvailability: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/leave-availability/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch a supporting document as a blob through the authenticated preview endpoint,
     * so the storage URL of the file is never handed to the browser.
     */
    getDocumentBlob: async (id, documentId, fallbackName = 'document') => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/documents/${documentId}/preview/`,
            { headers: getHeaders() }
        );
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || error.detail || 'Failed to load document.');
        }
        return {
            blob: await response.blob(),
            filename: getDownloadFilename(response, fallbackName),
        };
    },

    /**
     * Update an existing leave request
     */
    update: async (id, data) => {
        const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(isFormData),
                body: isFormData ? data : JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Cancel a pending leave request
     */
    cancel: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/cancel/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Approve leave request by signatory
     */
    approve: async (id, comments = 'Approved') => {
        const text = typeof comments === 'string' ? comments.trim() || 'Approved' : 'Approved';
        const payload = typeof comments === 'object' && comments !== null
            ? comments
            : { comments: text, comment: text, remarks: text };
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/approve/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Reject leave request by signatory
     */
    reject: async (id, comments = '') => {
        const text = typeof comments === 'string' ? comments.trim() : '';
        const payload = typeof comments === 'object' && comments !== null
            ? comments
            : { comments: text, comment: text, remarks: text };
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/reject/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Override approve leave request (admin/HR)
     */
    overrideApprove: async (id, comments = 'Approved') => {
        const text = typeof comments === 'string' ? comments.trim() || 'Approved' : 'Approved';
        const payload = typeof comments === 'object' && comments !== null
            ? comments
            : { comments: text, comment: text, remarks: text };
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/override-approve/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Bulk approve or reject leave requests
     * @param {Object} params
     * @param {'approve'|'reject'} params.action
     * @param {Array<number|string>} params.leave_request_ids
     * @param {string} [params.comments]
     */
    bulkAction: async ({ action, leave_request_ids, comments = '' }) => {
        const payload = {
            action,
            leave_request_ids: leave_request_ids.map(Number),
            ...(comments ? { comments: comments.trim() } : {}),
        };
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/bulk-action/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Override reject leave request (admin/HR)
     */
    overrideReject: async (id, comments = '') => {
        const text = typeof comments === 'string' ? comments.trim() : '';
        const payload = typeof comments === 'object' && comments !== null
            ? comments
            : { comments: text, comment: text, remarks: text };
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/override-reject/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Download / Export leave request PDF document
     */
    exportPdf: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/download_leave_request_pdf/`,
            { headers: getHeaders() }
        );
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || error.detail || 'Failed to export leave request to PDF.');
        }
        return {
            blob: await response.blob(),
            filename: getDownloadFilename(response, `leave_request_${id}.pdf`),
        };
    },

    export: async (id) => {
        return leaveManagementApi.exportPdf(id);
    },

    /**
     * Download leave request summary PDF report
     */
    downloadLeaveRequestSummary: async ({
        company_id,
        selected_date,
        start_date,
        end_date,
        leave_status,
        location_ids,
    } = {}) => {
        const queryParams = new URLSearchParams();
        if (company_id) queryParams.append('company_id', company_id);
        if (selected_date) queryParams.append('selected_date', selected_date);
        if (start_date) queryParams.append('start_date', start_date);
        if (end_date) queryParams.append('end_date', end_date);
        if (leave_status) queryParams.append('leave_status', leave_status);
        if (location_ids) {
            const locStr = Array.isArray(location_ids) ? location_ids.join(',') : location_ids;
            if (locStr) queryParams.append('location_ids', locStr);
        }

        const url = `${API_BASE_URL}/api/service_leave_management/leave-management/download_leave_request_summary/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return downloadBlobResponse(response, 'leave_request_summary.pdf');
    },

    /**
     * Record History & Model History audit logs
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_leave_management/leave-management/${id}/history/`
            : `${API_BASE_URL}/api/service_leave_management/leave-management/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export default leaveManagementApi;
