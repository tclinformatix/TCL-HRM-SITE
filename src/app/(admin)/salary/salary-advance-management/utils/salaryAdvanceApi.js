import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import downloadBlobResponse from '@/utils/downloadBlob';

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

    get: async ({ companyId, status, employeeId, pay_period_id, start_date, end_date, startDate, endDate, search, page = 1, pageSize = 10 }) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (status) queryParams.append('status', status);
        if (employeeId) queryParams.append('employee_id', employeeId);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);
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

    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getCompanyStatistics: async ({ companyId, start_date, end_date, pay_period_id } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (start_date) queryParams.append('start_date', start_date);
        if (end_date) queryParams.append('end_date', end_date);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/company-statistics/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getPayPeriodStatistics: async ({ companyId, pay_period_id } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/pay-period-statistics/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getEmployeeStatistics: async (employeeId, advanceId = null) => {
        const queryParams = new URLSearchParams();
        if (employeeId) queryParams.append('employee_id', employeeId);
        if (advanceId) queryParams.append('advance_id', advanceId);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee-statistics/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    exportReports: async (format, params = {}) => {
        const queryParams = new URLSearchParams();
        const cleanParams = {};

        Object.entries(params).forEach(([key, value]) => {
            let paramKey = key;
            if (key === 'companyId') paramKey = 'company_id';
            if (key === 'employeeId') paramKey = 'employee_id';
            if (key === 'status') paramKey = 'status_filter';
            if (key === 'status_filter') paramKey = 'status_filter';
            if (key === 'start_date') paramKey = 'start_date';
            if (key === 'end_date') paramKey = 'end_date';
            if (key === 'location_id') paramKey = 'location_id';
            if (key === 'detailed_breakdown') paramKey = 'detailed_breakdown';

            if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
                cleanParams[paramKey] = String(value);
            }
        });

        if (!cleanParams.company_id) {
            console.warn('[salaryAdvanceApi.exportReports] Ignored call: company_id is required.');
            throw new Error('Company ID is required');
        }

        Object.entries(cleanParams).forEach(([key, value]) => {
            queryParams.set(key, value);
        });

        const endpoint = format === 'excel'
            ? '/api/service_payroll/salary-advances/export-excel/'
            : '/api/service_payroll/salary-advances/export-pdf/';

        const token = secureTokenManager.getToken('access_token');
        const headers = {
            Authorization: `Bearer ${token}`,
        };

        const response = await fetch(
            `${API_BASE_URL}${endpoint}?${queryParams.toString()}`,
            { headers }
        );

        const fallbackFilename = format === 'excel' ? 'salary_advances_reports.xlsx' : 'salary_advances_reports.pdf';
        return downloadBlobResponse(response, fallbackFilename);
    },

    exportPeriodicBreakdown: async (format, params = {}) => {
        const queryParams = new URLSearchParams();
        const cleanParams = {
            export_type: format,
        };

        Object.entries(params).forEach(([key, value]) => {
            let paramKey = key;
            if (key === 'companyId') paramKey = 'company_id';
            if (key === 'employeeId') paramKey = 'employee_id';
            if (key === 'status') paramKey = 'status_filter';
            if (key === 'status_filter') paramKey = 'status_filter';
            if (key === 'location_id') paramKey = 'location_id';
            if (key === 'pay_period_id') paramKey = 'pay_period_id';

            if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
                cleanParams[paramKey] = String(value);
            }
        });

        if (!cleanParams.company_id) {
            console.warn('[salaryAdvanceApi.exportPeriodicBreakdown] Ignored call: company_id is required.');
            throw new Error('Company ID is required');
        }

        Object.entries(cleanParams).forEach(([key, value]) => {
            queryParams.set(key, value);
        });

        const endpoint = '/api/service_payroll/salary-advances/export-employee-advance-breakdown/';

        const token = secureTokenManager.getToken('access_token');
        const headers = {
            Authorization: `Bearer ${token}`,
        };

        const response = await fetch(
            `${API_BASE_URL}${endpoint}?${queryParams.toString()}`,
            { headers }
        );

        const fallbackFilename = format === 'excel' ? 'salary_advance_periodic_breakdown.xlsx' : 'salary_advance_periodic_breakdown.pdf';
        return downloadBlobResponse(response, fallbackFilename);
    },
};
