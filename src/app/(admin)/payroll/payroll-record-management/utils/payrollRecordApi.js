import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { downloadBlob, http, normalizeParams, todayDhaka } from '@/core';

const ROOT = '/api/service_payroll';

/**
 * Payroll Record Management API client backed by `http` (`@/core`) + `authenticatedFetch` + `downloadBlob`.
 */
export const payrollRecordApi = {
  /** `{ page, page_size, search, company_id, location_id }` -> paged runs (also exposed as `get` for `useCrudList`). */
  runs: (params = {}) =>
    http.get(`${ROOT}/payroll-runs/fetch-all/`, {
      params: normalizeParams(params, { keyMap: { companyId: 'company_id', pageSize: 'page_size' } }),
    }),

  get: (params = {}) => payrollRecordApi.runs(params),

  /** Filter dropdowns (`companies` + `locations`) adapted for `CrudFilterPanel`. */
  getUtils: async (params = {}) => {
    const out = {};
    if (params?.static || (!params?.location && !params?.locations)) {
      const data = await payrollRecordApi.getCompanies();
      out.companies = Array.isArray(data) ? data : data?.results || [];
    }
    if (params?.location || params?.locations) {
      const data = await payrollRecordApi.getLocations();
      const raw = Array.isArray(data) ? data : data?.results || [];
      const companyId = params?.company_id ?? params?.company;
      const search = String(params?.location_search || '').trim().toLowerCase();
      out.locations = raw.filter((loc) => {
        if (companyId && String(loc.company) !== String(companyId)) return false;
        if (search) {
          const text = `${loc.name || loc.location_name || ''} ${loc.location_code || ''}`.toLowerCase();
          if (!text.includes(search)) return false;
        }
        return true;
      });
    }
    return out;
  },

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

  exportPayroll: async ({
    company,
    payrollRunId,
    exportType = 'summary',
    exportFormat = 'excel',
    runName = '',
  }) => {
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

    const dateStamp = todayDhaka();
    const ext = exportType === 'statement' ? 'pdf' : exportFormat === 'excel' ? 'xlsx' : 'pdf';
    const safeRun = String(runName || payrollRunId).replace(/[^a-zA-Z0-9_-]+/g, '_');
    const fallback = `payroll_${exportType}_${safeRun}_${dateStamp}.${ext}`;

    return downloadBlob(response, fallback);
  },
};

export default payrollRecordApi;
