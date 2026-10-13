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

export const payrollRunApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    get: async ({ companyId, page, pageSize, search, ...filters } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);
        if (search) queryParams.append('search', search);

        // Serialize additional active filters
        Object.entries(filters).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/fetch/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /** Run counts and net pay per status, for the list page's pipeline strip. */
    statusSummary: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key === 'companyId' ? 'company_id' : key, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/status-summary/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    verify: async ({ company_id, location_ids, pay_period_id, employee_search = '' }) => {
        const queryParams = new URLSearchParams();
        if (company_id) queryParams.append('company_id', company_id);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);
        if (employee_search) queryParams.append('employee_search', employee_search);

        if (Array.isArray(location_ids)) {
            location_ids.forEach(id => queryParams.append('location_ids', id));
        } else if (location_ids) {
            queryParams.append('location_ids', location_ids);
        }

        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/verify/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    fetchExcluded: async ({ company_id, location_ids, pay_period_id, page = 1, page_size = 10, employee_search = '' }) => {
        if (!pay_period_id) return { results: [], count: 0 };
        const queryParams = new URLSearchParams();
        if (company_id) queryParams.append('company_id', company_id);
        queryParams.append('pay_period_id', pay_period_id);
        if (page) queryParams.append('page', page);
        if (page_size) queryParams.append('page_size', page_size);
        if (employee_search) queryParams.append('employee_search', employee_search);

        if (Array.isArray(location_ids)) {
            location_ids.forEach(id => queryParams.append('location_ids', id));
        } else if (location_ids) {
            queryParams.append('location_ids', location_ids);
        }

        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/verify/excluded/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/history/`
            : `${API_BASE_URL}/api/service_payroll/payroll-runs/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getDetail: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/detail/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    calculate: async (id, data) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/calculate/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Who could still be added to an already-calculated run.
     *
     * The eligibility rules are the backend's — the same ones the create-time verification
     * applies — so this is a preview of what add-employees would accept, not a second
     * opinion computed here.
     */
    addableEmployees: async (id, { location_ids = [], search = '' } = {}) => {
        const queryParams = new URLSearchParams();
        location_ids.forEach((locationId) => queryParams.append('location_ids', locationId));
        if (search) queryParams.append('search', search);
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/addable-employees/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Add employees (or whole locations) to a run and calculate only them.
     *
     * Not the same as editing the employee list and pressing Calculate: that deletes and
     * rebuilds every record, losing every manual edit on the sheet.
     */
    addEmployees: async (id, { employee_ids = [], location_ids = [] } = {}) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/add-employees/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ employee_ids, location_ids }),
        });
        return handleApiError(response);
    },

    finalize: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/finalize/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * The company's disbursement defaults — which method and account the modal opens on, and
     * whether it may be overridden at all.
     *
     * Returns the model defaults with `configured: false` when the company has never saved
     * the form, so the caller never has to distinguish "no settings" from "settings that
     * happen to match the defaults" — every other reader falls back to exactly these values.
     */
    getDisbursementSettings: async (companyId) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll/disbursement-settings/?company_id=${companyId}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    markPaid: async (id, data) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/mark-paid/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data || {}),
        });
        return handleApiError(response);
    },

    /**
     * Every ledger voucher this run produced: the accrual, plus one per payment batch.
     *
     * Also reports a failed posting. The accrual runs in a background task, so without this
     * a run could sit approved-but-unposted with nothing on screen to say so.
     */
    getErpVouchers: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/erp-vouchers/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Re-attempt a voucher this run failed to post.
     *
     * For the ordinary case where ERP refused the accrual over something configurable — an
     * unmapped GL account, an employee with no cost centre — and somebody has since fixed
     * it. The automatic retries are spent within about eighty minutes of the approval, so
     * without this the run stays unposted no matter what is corrected.
     *
     * Safe to press twice: the backend only re-posts a voucher in FAILED state, and ERP
     * returns the existing voucher for a repeated request rather than raising a second one.
     */
    retryErpVouchers: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${id}/retry-vouchers/`;
        const response = await fetch(url, { method: 'POST', headers: getHeaders() });
        return handleApiError(response);
    },

    fetchPayrollEmployees: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/payroll-employees/?payroll_run_id=${id}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    fetchRecords: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-records/fetch-all/?payroll_run_id=${id}&payroll_run=${id}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    updateRecords: async (records) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-records/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify({ payroll_records: records }),
        });
        return handleApiError(response);
    },

    getCompanySettings: async (companyId) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-records/utils/?company_id=${companyId}&payroll_setting=true`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /** Loans and advances this run will deduct — computed by the calculation's own selection. */
    fetchRecoveryPreview: async (runId) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/${runId}/recovery-preview/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    fetchEmployeesDueLoan: async (companyId) => {
        if (!companyId) {
            throw new Error('company_id is required');
        }
        const queryParams = new URLSearchParams({ company_id: companyId });
        // Limits the list to the run's own employees.
        if (payrollRunId) queryParams.append('payroll_run_id', payrollRunId);
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/employees-loans/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    fetchCompareRuns: async (companyId) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/utils/?company_id=${companyId}&payroll_run=true`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    exportCompareRuns: async (baseRunId, comparisonRuns, exportFormat, systemGenerated) => {
        const queryParams = new URLSearchParams({
            base_payroll_run: baseRunId.toString(),
            comparison_runs: comparisonRuns.join(','),
            export_format: exportFormat,
            system_generated: systemGenerated ? 'true' : 'false'
        });
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/compare-payroll-runs/?${queryParams.toString()}`;
        return fetch(url, { headers: getHeaders() });
    },

    exportReport: async (exportType, params) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val.toString());
            }
        });

        let endpoint = '';
        if (exportType === 'basic_export') {
            endpoint = '/api/service_payroll/payroll-runs/export-payroll/';
        } else if (exportType === 'main_report') {
            endpoint = '/api/service_payroll/payroll-runs/export-main-report/';
        } else if (exportType === 'location_reports') {
            endpoint = '/api/service_payroll/payroll-runs/export-location-reports/';
        } else if (exportType === 'tax_report') {
            endpoint = '/api/service_payroll/payroll-runs/get-tax-report-by-location/';
        }

        const url = `${API_BASE_URL}${endpoint}?${queryParams.toString()}`;
        return fetch(url, { headers: getHeaders() });
    },

    downloadTemplate: async (payrollRunId, companyId) => {
        const queryParams = new URLSearchParams({
            type: 'excel',
            company: companyId?.toString() || '',
            payroll_run: payrollRunId?.toString() || ''
        });
        const url = `${API_BASE_URL}/api/service_payroll/payroll-records/export-template/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Failed to download template' }));
            throw new Error(error.error || error.detail || error.message || 'Failed to download template');
        }
        const blob = await response.blob();

        // Try to get filename from response headers, fallback to generated name
        const contentDisposition = response.headers.get('content-disposition');
        let filename = `payroll_template_${payrollRunId}.xlsx`;
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
            if (filenameMatch && filenameMatch[1]) {
                filename = filenameMatch[1].replace(/['"]/g, '');
            }
        }

        return { blob, filename };
    },

    bulkUpdate: async (formData) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-records/bulk-update/`;
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });
        return handleApiError(response);
    },

    deleteRecord: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-records/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    recalculateRecord: async (payrollRecordId) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-records/recalculate/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ payroll_record_id: payrollRecordId }),
        });
        return handleApiError(response);
    },

    exportPayPeriodSummary: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const apiKey = (key === 'companyId' || key === 'company_id') ? 'company' : key;
                queryParams.append(apiKey, value);
            }
        });
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/export-pay-period-summary/?${queryParams.toString()}`;
        return fetch(url, { headers: getHeaders() });
    },

    // ── Simulations ──────────────────────────────────────────────────────────
    // Calculated by the real payroll engine and rolled back: no run and no record is
    // created. Only saveSimulation writes, and only to the simulation tables.

    simulate: async (data) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/simulations/simulate/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    saveSimulation: async (data) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/simulations/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    listSimulations: async ({ company_id, pay_period_id, search, page = 1, page_size = 10 } = {}) => {
        const queryParams = new URLSearchParams();
        if (company_id) queryParams.append('company_id', company_id);
        if (pay_period_id) queryParams.append('pay_period_id', pay_period_id);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        if (page_size) queryParams.append('page_size', page_size);
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/simulations/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getSimulation: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/simulations/${id}/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    deleteSimulation: async (id) => {
        const url = `${API_BASE_URL}/api/service_payroll/payroll-runs/simulations/${id}/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};

