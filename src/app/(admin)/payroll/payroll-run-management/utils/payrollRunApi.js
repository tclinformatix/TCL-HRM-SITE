import BaseURL from '@/components/utils/BaseURL';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { http, normalizeParams } from '@/utils/httpClient';

// Bulk update of one run's records through the bulk_operations engine.
export const payrollRecordBulkApi = createBulkApi(
  '/api/service_payroll/payroll-records/bulk',
  BaseURL
);

const RUNS_ROOT = '/api/service_payroll/payroll-runs';
const RECORDS_ROOT = '/api/service_payroll/payroll-records';
const KEY_MAP = { company: 'company_id', companyId: 'company_id', pageSize: 'page_size' };

const clean = (params = {}) => normalizeParams(params, { keyMap: KEY_MAP });

export const payrollRunApi = {
  basePath: RUNS_ROOT,

  getUtils: (params = {}) =>
    http.get(`${RUNS_ROOT}/utils/`, {
      params: clean(typeof params === 'string' ? { static: params } : params),
    }),

  get: ({ companyId, page, pageSize, search, ...filters } = {}) =>
    http.get(`${RUNS_ROOT}/fetch/`, {
      params: clean({
        ...filters,
        company_id: companyId ?? filters.company_id,
        page,
        page_size: pageSize ?? filters.page_size,
        search,
      }),
    }),

  /** Run counts and net pay per status, for the list page's pipeline strip. */
  statusSummary: (params = {}) =>
    http.get(`${RUNS_ROOT}/status-summary/`, { params: clean(params) }),

  create: (data) => http.post(`${RUNS_ROOT}/create/`, data),

  update: (id, data) => http.patch(`${RUNS_ROOT}/${id}/update/`, data),

  verify: ({ company_id, location_ids, pay_period_id, employee_search = '' } = {}) =>
    http.get(`${RUNS_ROOT}/verify/`, {
      params: clean({
        company_id,
        pay_period_id,
        employee_search,
        location_ids: Array.isArray(location_ids)
          ? location_ids
          : location_ids
            ? [location_ids]
            : undefined,
      }),
    }),

  fetchExcluded: ({
    company_id,
    location_ids,
    pay_period_id,
    page = 1,
    page_size = 10,
    employee_search = '',
  } = {}) => {
    if (!pay_period_id) return Promise.resolve({ results: [], count: 0 });
    return http.get(`${RUNS_ROOT}/verify/excluded/`, {
      params: clean({
        company_id,
        pay_period_id,
        page,
        page_size,
        employee_search,
        location_ids: Array.isArray(location_ids)
          ? location_ids
          : location_ids
            ? [location_ids]
            : undefined,
      }),
    });
  },

  delete: (id) => http.delete(`${RUNS_ROOT}/${id}/delete/`),

  getHistory: (id = null) => {
    const hasId = id !== null && id !== undefined && id !== '';
    return http.get(hasId ? `${RUNS_ROOT}/${id}/history/` : `${RUNS_ROOT}/model-history/`);
  },

  getModelHistory: () => http.get(`${RUNS_ROOT}/model-history/`),

  getDetail: (id) => http.get(`${RUNS_ROOT}/${id}/detail/`),

  getById: (id) => http.get(`${RUNS_ROOT}/${id}/detail/`),

  getRunSummary: (id) => http.get(`${RUNS_ROOT}/${id}/run-summary/`),

  calculate: (id, data) => http.post(`${RUNS_ROOT}/${id}/calculate/`, data),

  addableEmployees: (id, { location_ids = [], search = '' } = {}) =>
    http.get(`${RUNS_ROOT}/${id}/addable-employees/`, {
      params: clean({
        location_ids: location_ids.length > 0 ? location_ids : undefined,
        search,
      }),
    }),

  addEmployees: (id, { employee_ids = [], location_ids = [] } = {}) =>
    http.post(`${RUNS_ROOT}/${id}/add-employees/`, { employee_ids, location_ids }),

  finalize: (id) => http.post(`${RUNS_ROOT}/${id}/finalize/`),

  getDisbursementSettings: (companyId) =>
    http.get('/api/service_payroll/payroll/disbursement-settings/', {
      params: { company_id: companyId },
    }),

  markPaid: (id, data) => http.post(`${RUNS_ROOT}/${id}/mark-paid/`, data || {}),

  getCostCenterCoverage: (id) => http.get(`${RUNS_ROOT}/${id}/cost-center-coverage/`),

  getErpVouchers: (id) => http.get(`${RUNS_ROOT}/${id}/erp-vouchers/`),

  retryErpVouchers: (id) => http.post(`${RUNS_ROOT}/${id}/retry-vouchers/`),

  fetchPayrollEmployees: (id) =>
    http.get(`${RUNS_ROOT}/payroll-employees/`, { params: { payroll_run_id: id } }),

  fetchRecords: (id) =>
    http.get(`${RECORDS_ROOT}/fetch-all/`, {
      params: { payroll_run_id: id, payroll_run: id },
    }),

  updateRecords: (records) =>
    http.patch(`${RECORDS_ROOT}/update/`, { payroll_records: records }),

  getCompanySettings: (companyId) =>
    http.get(`${RECORDS_ROOT}/utils/`, {
      params: { company_id: companyId, payroll_setting: 'true' },
    }),

  fetchRecoveryPreview: (runId) => http.get(`${RUNS_ROOT}/${runId}/recovery-preview/`),

  fetchEmployeesDueLoan: (companyId, payrollRunId) => {
    if (!companyId) {
      return Promise.reject(new Error('company_id is required'));
    }
    return http.get(`${RUNS_ROOT}/employees-loans/`, {
      params: clean({ company_id: companyId, payroll_run_id: payrollRunId }),
    });
  },

  fetchCompareRuns: (companyId) =>
    http.get(`${RUNS_ROOT}/utils/`, {
      params: { company_id: companyId, payroll_run: 'true' },
    }),

  exportCompareRuns: (baseRunId, comparisonRuns, exportFormat, systemGenerated) => {
    const queryParams = new URLSearchParams({
      base_payroll_run: String(baseRunId),
      comparison_runs: comparisonRuns.join(','),
      export_format: String(exportFormat),
      system_generated: systemGenerated ? 'true' : 'false',
    });
    return authenticatedFetch(
      `${BaseURL}${RUNS_ROOT}/compare-payroll-runs/?${queryParams.toString()}`
    );
  },

  exportReport: (exportType, params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        queryParams.append(key, String(val));
      }
    });

    const endpointMap = {
      basic_export: `${RUNS_ROOT}/export-payroll/`,
      main_report: `${RUNS_ROOT}/export-main-report/`,
      location_reports: `${RUNS_ROOT}/export-location-reports/`,
      tax_report: `${RUNS_ROOT}/get-tax-report-by-location/`,
    };
    const endpoint = endpointMap[exportType] || '';
    return authenticatedFetch(`${BaseURL}${endpoint}?${queryParams.toString()}`);
  },

  deleteRecord: (id) => http.delete(`${RECORDS_ROOT}/${id}/delete/`),

  recalculateRecord: (payrollRecordId) =>
    http.post(`${RECORDS_ROOT}/recalculate/`, { payroll_record_id: payrollRecordId }),

  exportPayPeriodSummary: (params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        const apiKey = key === 'companyId' || key === 'company_id' ? 'company' : key;
        queryParams.append(apiKey, String(value));
      }
    });
    return authenticatedFetch(
      `${BaseURL}${RUNS_ROOT}/export-pay-period-summary/?${queryParams.toString()}`
    );
  },

  // ── Simulations ──────────────────────────────────────────────────────────
  simulate: (data) => http.post(`${RUNS_ROOT}/simulations/simulate/`, data),

  saveSimulation: (data) => http.post(`${RUNS_ROOT}/simulations/`, data),

  listSimulations: ({ company_id, pay_period_id, search, page = 1, page_size = 10 } = {}) =>
    http.get(`${RUNS_ROOT}/simulations/`, {
      params: clean({ company_id, pay_period_id, search, page, page_size }),
    }),

  getSimulation: (id) => http.get(`${RUNS_ROOT}/simulations/${id}/`),

  deleteSimulation: (id) => http.delete(`${RUNS_ROOT}/simulations/${id}/`),
};

export default payrollRunApi;
