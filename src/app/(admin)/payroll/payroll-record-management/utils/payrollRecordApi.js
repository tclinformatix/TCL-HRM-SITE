import BaseURL from '@/components/utils/BaseURL';
import { saveBlob } from '@/utils/downloadBlob';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import {
  buildReportQuery,
  createReportApi,
  downloadBlob,
  http,
  openPdfPreview,
  todayDhaka,
} from '@/core';

const ROOT = '/api/service_payroll';
const BROWSE = `${ROOT}/payroll-records/browse`;

/** Reports this page may download, limited by the server to the reader's own locations. */
export const recordReports = createReportApi(`${ROOT}/payroll-records/reports`, {
  baseUrl: BaseURL,
});

export const REPORT = {
  PERIOD: 'payroll-pay-period',
  RUN: 'payroll-register',
  EMPLOYEE: 'payroll-employee-history',
  COMPARISON: 'payroll-comparison',
};

const openRunDocument = (path, params) => {
  openPdfPreview({
    path: `${ROOT}/payroll-runs/${path}/`,
    query: new URLSearchParams(params).toString(),
  });
  return { opened: true };
};

const downloadRunDocument = async (path, params, fallbackName) => {
  const response = await authenticatedFetch(
    `${BaseURL}${ROOT}/payroll-runs/${path}/?${new URLSearchParams(params)}`,
    { method: 'GET' }
  );
  return downloadBlob(response, fallbackName);
};

const fileName = (kind, name, extension) =>
  `${kind}_${String(name).replace(/[^a-zA-Z0-9_-]+/g, '_')}_${todayDhaka()}.${extension}`;

/** Part of a run must not be saved under the name of the whole. */
const documentName = (run, filters) =>
  Object.keys(filters).length ? `${run.run_name}_filtered` : run.run_name;

export const payrollRecordApi = {
  /** Dropdown lists. The company picker asks with `static`, which this endpoint calls `company`. */
  getUtils: ({ static: isStatic, ...params } = {}) =>
    http.get(`${BROWSE}/utils/`, { params: isStatic ? { ...params, company: 'true' } : params }),

  runs: (params) => http.get(`${BROWSE}/runs/`, { params }),

  /** Needs `company_id` and one of `pay_period_id`, `payroll_run_id`, `employee_id`. */
  records: (params) => http.get(`${BROWSE}/`, { params }),

  /** Compares `pay_period_id` with `compare_period_id`, or with the last period before it. */
  compare: (params) => http.get(`${BROWSE}/compare/`, { params }),

  payslip: (recordId) => http.get(`${BROWSE}/${recordId}/`),

  forecast: ({ companyId, employeeId }) =>
    http.get(`${BROWSE}/forecast/`, {
      params: { company_id: companyId, employee_id: employeeId },
    }),

  previewReport: ({ slug, companyId, filters }) =>
    openPdfPreview({
      path: recordReports.reportPdfPath(slug),
      query: buildReportQuery(companyId, filters),
    }),

  downloadReport: async ({ slug, companyId, filters }) => {
    const { blob, filename } = await recordReports.downloadExcel(slug, companyId, filters);
    saveBlob(blob, filename);
    return filename;
  },

  /** The official payroll sheet for one run. `format` is `excel` or `pdf`. */
  downloadPayrollSheet: ({ companyId, run, format, filters = {} }) => {
    const params = { ...filters, company: companyId, payroll_run: run.id, type: format };
    if (format === 'pdf') return openRunDocument('export-payroll', params);
    return downloadRunDocument(
      'export-payroll',
      params,
      fileName('payroll_sheet', documentName(run, filters), 'xlsx')
    );
  },

  /** Payslips for a whole run, for the records `filters` leave, or for one employee in it. */
  openPayslips: ({ companyId, run, employeeId = '', filters = {} }) =>
    openRunDocument('export-payroll-batch-doc', {
      ...filters,
      company: companyId,
      payroll_run_id: run.id,
      ...(employeeId ? { employee_id: employeeId } : {}),
    }),
};

payrollRecordApi.getUtils._scopeKey = `${BROWSE}/utils/`;

export default payrollRecordApi;
