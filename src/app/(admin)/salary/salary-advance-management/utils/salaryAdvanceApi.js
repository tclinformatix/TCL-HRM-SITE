import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import downloadBlobResponse from '@/utils/downloadBlob';

const API_BASE_URL = BaseURL;



const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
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

    /** The basic-salary / projected-net-pay caps for `employeeId` against a period. */
    getAdvanceHeadroom: async ({ employeeId, recoveryStartPeriod, excludeAdvance } = {}) => {
        const queryParams = new URLSearchParams();
        queryParams.append('employee', employeeId);
        queryParams.append('recovery_start_period', recoveryStartPeriod);
        if (excludeAdvance) queryParams.append('exclude_advance', excludeAdvance);
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/advance-headroom/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Not-migrated Emergency Advance records the create modal can import.
     * Importing one sends `source_emergency_record` with the create payload.
     */
    getImportableEmergencyRecords: async ({ companyId, employeeId, search, page = 1, pageSize = 50 } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (employeeId) queryParams.append('employee_id', employeeId);
        if (search) queryParams.append('search', search);
        queryParams.append('page', page);
        queryParams.append('page_size', pageSize);
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/importable-emergency-records/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({ companyId, company_id, status, employeeId, employee_id, pay_period_id, start_date, end_date, startDate, endDate, search, page = 1, pageSize = 10 }) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);
        if (status) queryParams.append('status', status);
        const resolvedEmployeeId = employeeId || employee_id;
        if (resolvedEmployeeId) queryParams.append('employee_id', resolvedEmployeeId);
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

    /**
     * Pay out an approved advance and post the ERP voucher.
     *
     * Replaces the old `markPaid`, which hit `/mark-paid/` — a bare status flip with no
     * amount, date or account behind it. That endpoint no longer exists: an advance that is
     * "paid" without a record of what left the bank is what this whole integration removes.
     *
     * Blocking. If ERP refuses, nothing is written and the advance stays APPROVED, so the
     * error is worth showing to the user verbatim.
     */
    /**
     * Pay out several approved advances on ONE voucher.
     *
     * `disburse` above is unchanged and remains right for a single payment made
     * deliberately. This exists because paying out a batch through it raised a voucher per
     * employee — twenty advances, twenty vouchers awaiting approval, for one act of paying
     * people. `items` is `[{ id, cheque? }]`; the rest of the body is the batch-wide
     * method, account, date and cheque book each item falls back to.
     *
     * All or nothing: the voucher is one entry, so a refusal pays out nobody.
     */
    disburseBatch: async (items, payload = {}) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/disburse-batch/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify({ ...payload, items }) }
        );
        return handleApiError(response);
    },

    disburse: async (id, payload = {}) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/disburse/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) }
        );
        return handleApiError(response);
    },

    voidDisbursement: async (disbursementId, payload = {}) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${disbursementId}/void-disbursement/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) }
        );
        return handleApiError(response);
    },

    /** Disbursements against one advance, each with the ERP voucher it produced. */
    getDisbursements: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/${id}/disbursements/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /** Bank accounts an advance may be paid from. Proxied from ERP, which owns the list. */
    getErpBankAccounts: async (companyId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/erp-bank-accounts/?company_id=${companyId}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getCompanyStatistics: async ({ companyId, company_id, pay_period_id, start_date, end_date } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);
        if (start_date) queryParams.append('start_date', start_date);
        if (end_date) queryParams.append('end_date', end_date);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/company-statistics/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * `advanceId` is required by the endpoint — it scopes the recovery schedule
     * to the advance being viewed. Omitting it 400s, which is what left the
     * details page's whole bottom section empty. Matches loanApi's signature.
     */
    /**
     * Recovery schedule + advance history for the employee who holds this
     * advance. Takes the advance id alone — see loanApi.getEmployeeStatistics.
     */
    getEmployeeStatistics: async (advanceId, employeeId) => {
        const params = new URLSearchParams({ advance_id: advanceId });
        if (employeeId) params.set('employee_id', employeeId);
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/salary-advances/employee-statistics/?${params.toString()}`,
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

        const fallbackFilename = format === 'excel' ? 'salary_advance_reports.xlsx' : 'salary_advance_reports.pdf';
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

    exportCompanyReport: async (format, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, value);
            }
        });
        const pathSuffix = format === 'excel' ? 'company/excel/' : 'company/';
        const url = `${API_BASE_URL}/api/service_payroll/salary-advances/reports/${pathSuffix}?${queryParams.toString()}`;
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const fallbackFilename = format === 'excel' ? 'company_wise_salary_advance_report.xlsx' : 'company_wise_salary_advance_report.pdf';
        return downloadBlobResponse(response, fallbackFilename);
    },

    exportPayPeriodReport: async (format, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const apiKey = (key === 'companyId' ? 'company_id' : (key === 'payPeriodId' || key === 'pay_period_id' ? 'pay_period_id' : key));
                queryParams.append(apiKey, value);
            }
        });
        const pathSuffix = format === 'excel' ? 'pay-period/excel/' : 'pay-period/';
        const url = `${API_BASE_URL}/api/service_payroll/salary-advances/reports/${pathSuffix}?${queryParams.toString()}`;
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const fallbackFilename = format === 'excel' ? 'pay_period_wise_salary_advance_report.xlsx' : 'pay_period_wise_salary_advance_report.pdf';
        return downloadBlobResponse(response, fallbackFilename);
    },

    exportEmployeeReport: async (format, params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const apiKey = (key === 'companyId' ? 'company_id' : (key === 'employeeId' || key === 'employee_id' ? 'employee_id' : key));
                queryParams.append(apiKey, value);
            }
        });
        const pathSuffix = format === 'excel' ? 'employee/excel/' : 'employee/';
        const url = `${API_BASE_URL}/api/service_payroll/salary-advances/reports/${pathSuffix}?${queryParams.toString()}`;
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const fallbackFilename = format === 'excel' ? 'employee_wise_salary_advance_report.xlsx' : 'employee_wise_salary_advance_report.pdf';
        return downloadBlobResponse(response, fallbackFilename);
    },

    /** See loanApi.statementPdfPath — same mechanism, same reasoning. */
    statementPdfPath: (id) => `/api/service_payroll/salary-advances/reports/${id}/advance-detail/`,
};
