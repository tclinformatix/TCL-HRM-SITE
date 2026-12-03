import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { http, normalizeParams } from '@/utils/httpClient';
import { TAX_SUMMARY_CONFIG } from '../config/module.config';

const ROOT = TAX_SUMMARY_CONFIG.apiBasePath;

const cleanSummaryParams = (params = {}) => {
  const normalized = normalizeParams(params, {
    keyMap: {
      company: 'company_id',
      companyId: 'company_id',
      pageSize: 'page_size',
    },
  });
  Object.keys(normalized).forEach((key) => {
    if (normalized[key] === 'undefined' || normalized[key] === 'null') {
      delete normalized[key];
    }
  });
  return normalized;
};

const downloadFile = async (response, defaultFilename) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Export failed' }));
    throw new Error(error.error || error.detail || 'Export failed');
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;

  const disposition = response.headers.get('content-disposition');
  let filename = defaultFilename;
  if (disposition && disposition.indexOf('attachment') !== -1) {
    const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
    const matches = filenameRegex.exec(disposition);
    if (matches != null && matches[1]) {
      filename = matches[1].replace(/['"]/g, '');
    }
  }

  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

export const taxSummaryApi = {
  basePath: ROOT,

  getUtils: (params = {}) => {
    const cleaned = cleanSummaryParams(
      typeof params === 'string' ? { static: params } : params
    );
    return http.get(`${ROOT}/utils/`, { params: cleaned });
  },

  get: (params = {}) => {
    const cleaned = cleanSummaryParams(params);
    // Payroll run & employee selectors switch to direct summary views rather than filtering fetch-all
    delete cleaned.payroll_run_id;
    delete cleaned.employee_id;

    if (!cleaned.company_id) {
      return Promise.resolve({ results: [], count: 0 });
    }

    return http.get(`${ROOT}/fetch-all/`, { params: cleaned });
  },

  list: (params = {}) => taxSummaryApi.get(params),

  getFiscalYearSummary: (params = {}) => {
    const cleaned = cleanSummaryParams(params);
    if (!cleaned.company_id) {
      return Promise.resolve(null);
    }
    return http.get(`${ROOT}/fiscal-year-summary/`, { params: cleaned });
  },

  getPayrollRunSummary: (payrollRunPk) =>
    http.get(`${ROOT}/${payrollRunPk}/payroll-run-summary/`),

  getEmployeesWithTax: (payrollRunId) =>
    http.get(`${ROOT}/employee-with-tax/`, {
      params: { payroll_run_id: payrollRunId },
    }),

  getEmployeeTaxDetails: (payrollRunId, employeeId) =>
    http.get(`${ROOT}/employee-tax-details/`, {
      params: { payroll_run_id: payrollRunId, employee_id: employeeId },
    }),

  exportFiscalYearSummary: async (params = {}, format) => {
    const cleaned = cleanSummaryParams(params);
    if (!cleaned.company_id) {
      throw new Error('Company ID is required');
    }

    const queryParams = new URLSearchParams(cleaned);
    if (format) {
      queryParams.set('export_format', String(format));
    }

    const response = await authenticatedFetch(
      `${BaseURL}${ROOT}/export-fiscal-year-summary/?${queryParams.toString()}`
    );
    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    return downloadFile(response, `fiscal_year_tax_summary.${ext}`);
  },

  exportPayrollRunSummary: async (payrollRunPk, format, withEmployees) => {
    const queryParams = new URLSearchParams();
    if (format) {
      queryParams.set('export_format', String(format));
    }
    if (withEmployees !== undefined) {
      queryParams.set('with_employees', String(withEmployees));
    }

    const response = await authenticatedFetch(
      `${BaseURL}${ROOT}/${payrollRunPk}/export-payroll-run-summary/?${queryParams.toString()}`
    );
    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    return downloadFile(response, `payroll_run_tax_summary_${payrollRunPk}.${ext}`);
  },

  exportEmployeeTaxDetails: async (payrollRunId, employeeId, format) => {
    const queryParams = new URLSearchParams();
    if (payrollRunId) {
      queryParams.set('payroll_run_id', String(payrollRunId));
    }
    if (employeeId) {
      queryParams.set('employee_id', String(employeeId));
    }
    if (format) {
      queryParams.set('export_format', String(format));
    }

    const response = await authenticatedFetch(
      `${BaseURL}${ROOT}/export-employee-tax-details/?${queryParams.toString()}`
    );
    const ext = format === 'excel' ? 'xlsx' : 'pdf';
    return downloadFile(response, `employee_tax_details_${employeeId}.${ext}`);
  },
};

export default taxSummaryApi;
