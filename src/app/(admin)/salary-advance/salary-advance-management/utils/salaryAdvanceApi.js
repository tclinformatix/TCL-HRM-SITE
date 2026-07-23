import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const message = error.error || error.detail || error.message || 'API request failed';
        throw new Error(message);
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

export const salaryAdvanceApi = {
    getUtils: async (params = {}) => {

        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({ companyId, status, employeeId, start_date, end_date, startDate, endDate, search, page = 1, pageSize = 10 }) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (status) queryParams.append('status', status);
        if (employeeId) queryParams.append('employee_id', employeeId);
        const resolvedStartDate = start_date || startDate;
        const resolvedEndDate = end_date || endDate;
        if (resolvedStartDate) queryParams.append('start_date', resolvedStartDate);
        if (resolvedEndDate) queryParams.append('end_date', resolvedEndDate);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/fetch-all/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/fetch-advance/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/create/`,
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
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/update/`,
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
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/salary-advances/history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    approve: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/approve/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    reject: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/reject/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    markPaid: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/mark-paid/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getStatistics: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/statistics/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getSalaryTable: async (companyId, employeeId = null) => {
        let url = `${API_BASE_URL}/api/service_payroll/salary-advances/salary-table/?company_id=${companyId}`;
        if (employeeId) {
            url += `&employee_id=${employeeId}`;
        }
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    exportPeriodicReportBlob: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/export-periodic-report/?${queryParams.toString()}`,
            { headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` } }
        );
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Export failed' }));
            throw new Error(error.error || 'Failed to export report');
        }
        const blob = await response.blob();
        const contentDisposition = response.headers.get('Content-Disposition');
        return { blob, contentDisposition };
    },

    exportAdvancesReportBlob: async (format, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const endpoint = format === 'excel' ? 'export-excel' : 'export-pdf';
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${endpoint}/?${queryParams.toString()}`,
            { headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` } }
        );
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Export failed' }));
            throw new Error(error.error || 'Failed to export report');
        }
        const blob = await response.blob();
        const contentDisposition = response.headers.get('Content-Disposition');
        return { blob, contentDisposition };
    },

    exportSignatoryDetailsBlob: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/export-signatory-details/`,
            { headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` } }
        );
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Download failed' }));
            throw new Error(error.error || 'Failed to download signatory details');
        }
        return response.blob();
    },

    getLocations: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/business_company/company-location/fetch-all/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};
