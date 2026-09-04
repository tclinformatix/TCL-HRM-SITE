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

export const loanApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        // The endpoint is /api/service_payroll/loan/utils/
        // BUT wait, does the employee utils endpoint use /api/service_payroll/loan/employee/utils/?
        // Let's check the request details:
        // "after company_id is selected:
        // employee = true:
        // {
        //     "employees": {
        //         "count": 415,
        //         "next": "http://127.0.0.1:8000/api/service_payroll/loan/employee/utils/?employee=true&company_id=1&employees_page=2",
        //         ...
        //     }
        // }"
        // This indicates that when company_id is selected, loading employees goes to `/api/service_payroll/loan/employee/utils/`
        // whereas other properties (like pay_period or loan_type or static) go to `/api/service_payroll/loan/utils/`.
        // Let's check if we can route to employee/utils when employee is true, or just hit /api/service_payroll/loan/employee/utils/ for employee queries.
        // Let's check the API endpoint path. If params.employee is true, we should use `/api/service_payroll/loan/employee/utils/`.
        // Otherwise we use `/api/service_payroll/loan/utils/`.
        const isEmployeeQuery = params.employee === 'true' || params.employee === true;
        const endpointPath = isEmployeeQuery
            ? '/api/service_payroll/loan/employee/utils/'
            : '/api/service_payroll/loan/utils/';

        const response = await fetch(
            `${API_BASE_URL}${endpointPath}${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({ companyId, status, employeeId, loan_type_id, pay_period_id, start_date, end_date, startDate, endDate, search, page = 1, pageSize = 10 }) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (status) queryParams.append('status', status);
        if (employeeId) queryParams.append('employee_id', employeeId);
        if (loan_type_id) queryParams.append('loan_type_id', loan_type_id);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);
        const resolvedStartDate = start_date || startDate;
        const resolvedEndDate = end_date || endDate;
        if (resolvedStartDate) queryParams.append('start_date', resolvedStartDate);
        if (resolvedEndDate) queryParams.append('end_date', resolvedEndDate);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/${id}/detail/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * The loan's amortization table, plus whether interest is actually in force
     * for the company. Empty for any loan disbursed with interest switched off,
     * which is the default.
     */
    getInstallmentSchedule: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/${id}/installment-schedule/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/create/`,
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
            `${API_BASE_URL}/api/service_payroll/loan/${id}/update/`,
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
            `${API_BASE_URL}/api/service_payroll/loan/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/loan/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/loan/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/${id}/submit/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getCompanyStatistics: async ({ companyId, pay_period_id, start_date, end_date } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);
        if (start_date) queryParams.append('start_date', start_date);
        if (end_date) queryParams.append('end_date', end_date);

        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/company-statistics/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Repayment schedule + loan history for the employee who holds this loan.
     *
     * Takes the loan id alone: the endpoint derives the employee from it, which
     * is what lets the details page fetch this alongside the loan rather than
     * after it. `employeeId` stays available for callers that already hold one
     * and want it enforced.
     */
    getEmployeeStatistics: async (loanId, employeeId) => {
        const params = new URLSearchParams({ loan_id: loanId });
        if (employeeId) params.set('employee_id', employeeId);
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/employee-statistics/?${params.toString()}`,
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
            if (key === 'loan_type_id') paramKey = 'loan_type_id';
            if (key === 'start_date') paramKey = 'start_date';
            if (key === 'end_date') paramKey = 'end_date';
            if (key === 'location_id') paramKey = 'location_id';

            if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
                cleanParams[paramKey] = String(value);
            }
        });

        if (!cleanParams.company_id) {
            console.warn('[loanApi.exportReports] Ignored call: company_id is required.');
            throw new Error('Company ID is required');
        }

        Object.entries(cleanParams).forEach(([key, value]) => {
            queryParams.set(key, value);
        });

        const endpoint = format === 'excel'
            ? '/api/service_payroll/loan/export-excel/'
            : '/api/service_payroll/loan/export-pdf/';

        const token = secureTokenManager.getToken('access_token');
        const headers = {
            Authorization: `Bearer ${token}`,
        };

        const response = await fetch(
            `${API_BASE_URL}${endpoint}?${queryParams.toString()}`,
            { headers }
        );

        const fallbackFilename = format === 'excel' ? 'loan_reports.xlsx' : 'loan_reports.pdf';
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
            console.warn('[loanApi.exportPeriodicBreakdown] Ignored call: company_id is required.');
            throw new Error('Company ID is required');
        }

        Object.entries(cleanParams).forEach(([key, value]) => {
            queryParams.set(key, value);
        });

        const endpoint = '/api/service_payroll/loan/export-employee-loan-breakdown/';

        const token = secureTokenManager.getToken('access_token');
        const headers = {
            Authorization: `Bearer ${token}`,
        };

        const response = await fetch(
            `${API_BASE_URL}${endpoint}?${queryParams.toString()}`,
            { headers }
        );

        const fallbackFilename = format === 'excel' ? 'loan_periodic_breakdown.xlsx' : 'loan_periodic_breakdown.pdf';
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
        const url = `${API_BASE_URL}/api/service_payroll/loan/reports/${pathSuffix}?${queryParams.toString()}`;
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const fallbackFilename = format === 'excel' ? 'company_wise_loan_report.xlsx' : 'company_wise_loan_report.pdf';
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
        const url = `${API_BASE_URL}/api/service_payroll/loan/reports/${pathSuffix}?${queryParams.toString()}`;
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const fallbackFilename = format === 'excel' ? 'pay_period_wise_loan_report.xlsx' : 'pay_period_wise_loan_report.pdf';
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
        const url = `${API_BASE_URL}/api/service_payroll/loan/reports/${pathSuffix}?${queryParams.toString()}`;
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const fallbackFilename = format === 'excel' ? 'employee_wise_loan_report.xlsx' : 'employee_wise_loan_report.pdf';
        return downloadBlobResponse(response, fallbackFilename);
    },

    /**
     * Path handed to the PDF-preview proxy for the Loan Statement. The details
     * page opens it in a tab via `openPdfPreview` rather than fetching a blob,
     * so the viewer's Download button saves the backend's filename.
     *
     * There is deliberately no `exportPdf`/`exportExcel` here any more: the blob
     * download was the old flat statement, and its Excel twin has been removed
     * server-side. `DetailsActionsRenderer` discovers export support by
     * duck-typing this api object, so dropping them is what removes the Excel
     * menu item.
     */
    statementPdfPath: (id) => `/api/service_payroll/loan/reports/${id}/loan-detail/`,

    /**
     * Disbursements against one loan, each with the ERP voucher it produced.
     *
     * Also carries how much of the approved amount is still to be paid out, which is what
     * the detail page needs to decide whether to offer a further disbursement.
     */
    getDisbursements: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/${id}/disbursements/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    disburse: async (id, payload) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/${id}/disburse/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) }
        );
        return handleApiError(response);
    },

    /**
     * Pay out several approved loans on ONE voucher.
     *
     * `disburse` above is unchanged and remains right for a single payment made
     * deliberately. This exists because paying out a batch through it raised a voucher per
     * employee — twenty loans, twenty vouchers awaiting approval, for one act of paying
     * people. `items` is `[{ id, cheque? }]`; the rest of the body is the batch-wide
     * method, account, date and cheque book each item falls back to.
     *
     * All or nothing: the voucher is one entry, so a refusal pays out nobody.
     */
    disburseBatch: async (items, payload = {}) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/disburse-batch/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify({ ...payload, items }) }
        );
        return handleApiError(response);
    },

    voidDisbursement: async (disbursementId, payload = {}) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/${disbursementId}/void-disbursement/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) }
        );
        return handleApiError(response);
    },

    /** Bank accounts a loan may be paid from. Proxied from ERP, which owns the list. */
    getErpBankAccounts: async (companyId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/service_payroll/loan/erp-bank-accounts/?company_id=${companyId}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

