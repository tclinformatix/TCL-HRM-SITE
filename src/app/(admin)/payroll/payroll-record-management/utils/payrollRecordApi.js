import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { http, normalizeParams } from '@/utils/httpClient';

const ROOT = '/api/service_payroll';

const downloadBlobResponse = async (response, fallbackFilename) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || error.detail || 'Export failed.');
  }

  const blob = await response.blob();
  const contentDisposition = response.headers.get('Content-Disposition');
  let filename = fallbackFilename;

  if (contentDisposition) {
    const match = contentDisposition.match(/filename="?([^";\n]+)"?/i);
    if (match?.[1]) {
      filename = match[1].replace(/"/g, '').trim();
    }
  }

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

/**
 * Payroll Record Management API client backed by `httpClient` + `authenticatedFetch`.
 */
export const payrollRecordApi = {
  /** `{ page, page_size, search, company_id, location_id }` -> paged runs. */
  runs: (params = {}) =>
    http.get(`${ROOT}/payroll-runs/fetch-all/`, {
      params: normalizeParams(params, { keyMap: { companyId: 'company_id', pageSize: 'page_size' } }),
    }),

  /** `{ payroll_run_id, page, page_size, search }` -> paged records + totals. */
  records: (params = {}) =>
    http.get(`${ROOT}/payroll-records/fetch-all/`, {
      params: normalizeParams(params, { keyMap: { pageSize: 'page_size' } }),
    }),

  getRecordDetail: (recordId) =>
    http.get(`${ROOT}/payroll-records/${recordId}/fetch-payroll-record/`),

  updateRecord: (recordId, payload) =>
    http.put(`${ROOT}/payroll-records/${recordId}/update/individual/`, payload),

  getCompanies: () => http.get('/api/business_company/company/fetch-all/'),

  getLocations: () => http.get('/api/business_company/company-location/fetch-all/'),

  exportPayroll: async ({ company, payrollRunId, exportType = 'summary', exportFormat = 'excel', runName = '' }) => {
    const params = new URLSearchParams();
    let endpoint;

    if (exportType === 'statement') {
      endpoint = `${BaseURL}${ROOT}/payroll-runs/export-payroll-batch-doc/`;
      params.append('company', String(company));
      params.append('payroll_run_id', String(payrollRunId));
    } else {
      endpoint = `${BaseURL}${ROOT}/payroll-runs/export-payroll/`;
      params.append('company', String(company));
      params.append('type', String(exportFormat));
      params.append('payroll_run', String(payrollRunId));
    }

    const response = await authenticatedFetch(`${endpoint}?${params.toString()}`, {
      method: 'GET',
    });

    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const ext = exportType === 'statement' ? 'pdf' : exportFormat === 'excel' ? 'xlsx' : 'pdf';
    const safeRun = String(runName || payrollRunId).replace(/[^a-zA-Z0-9_-]+/g, '_');
    const fallback = `payroll_${exportType}_${safeRun}_${timestamp}.${ext}`;

    await downloadBlobResponse(response, fallback);
  },
};

export default payrollRecordApi;
