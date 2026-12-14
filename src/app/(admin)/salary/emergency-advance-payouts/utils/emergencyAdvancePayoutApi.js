import { createCrudApi } from '@/core';
import { EMERGENCY_ADVANCE_PAYOUT_CONFIG } from '../config/module.config';

const BASE = EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath;

export const emergencyAdvancePayoutApi = createCrudApi(BASE, {
  listPath: '/fetch-all/',
  detailPath: '/fetch/',
  historyPath: '/history/',
  modelHistoryPath: '/model-history/',
  defaultPageSize: 10,
  custom: ({ base, http, normalizeParams }) => ({
    /** Side panels of the create modal: last salary paid, last advance, open records. */
    getEmployeeContext: (companyId, employeeId) =>
      http.get(`${base}/employee-context/`, {
        params: normalizeParams({ company_id: companyId, employee_id: employeeId }),
      }),

    /**
     * What can be recorded for this employee and period: route, suggested and max amount, caps.
     * `recordId`: the record being edited, so its own open record does not block the period.
     */
    getCreationState: (companyId, employeeId, payPeriodId, recordId) =>
      http.get(`${base}/creation-state/`, {
        params: normalizeParams({
          company_id: companyId,
          employee_id: employeeId,
          pay_period_id: payPeriodId,
          record_id: recordId,
        }),
      }),

    /** KPI counts across the list's filters (status and next step ignored). */
    getSummary: (params = {}) =>
      http.get(`${base}/summary/`, { params: normalizeParams(params) }),

    /** Where a record stands and its one next step. */
    getResolution: (id) => http.get(`${base}/${id}/resolution/`),

    /**
     * Several employees and pay periods at once: `{ company_id, reason, rows }`.
     */
    bulkCreate: (data, { preview = false } = {}) =>
      http.post(`${base}/bulk-create/${preview ? '?preview=true' : ''}`, data),

    /** Pay the record from the employee's approved payroll. */
    resolveViaPayroll: (id, data) => http.post(`${base}/${id}/resolve/payroll/`, data),

    /** Raise the salary advance that resolves the record. */
    startAdvance: (id, data) => http.post(`${base}/${id}/resolve/advance/`, data),

    /**
     * Where each of `ids` stands now, brought up to date: `{ results: [{ id, employee_id,
     * employee_name, pay_period_name, location_name, amount, over_cap_acknowledged, resolution }],
     * missing }`. What a bulk action on the list acts on, so it never works from a stale row.
     */
    getBulkResolution: (companyId, ids) =>
        request(`${BASE}/bulk-resolution/${toQuery({ company_id: companyId, ids: ids.join(',') })}`),

    /**
     * Pay several records of **one** payroll run on one voucher: the disbursement modal's
     * payload plus `ids`. All or nothing; a refusal carries `rows: [{ id, error }]`.
     */
    bulkResolveViaPayroll: (data) =>
        request(`${BASE}/bulk-resolve/payroll/`, { method: 'POST', body: JSON.stringify(data) }),

    /**
     * Raise the advances of several records: `{ items: [{ id, amount }], remarks }`. Each is
     * raised or refused on its own: `{ results: [{ id, ok, advance_id?, error? }], raised, failed }`.
     */
    bulkStartAdvance: (data) =>
        request(`${BASE}/bulk-resolve/advance/`, { method: 'POST', body: JSON.stringify(data) }),

    /** Open records a payroll run should warn about, grouped by what they need. */
    getForRun: (payrollRunId) =>
      http.get(`${base}/for-run/`, { params: normalizeParams({ payroll_run_id: payrollRunId }) }),
  }),
});

export default emergencyAdvancePayoutApi;

/** The structured body of a thrown error, or `{}` (`code: 'over_cap'`, bulk `rows`). */
export const errorBody = (err) => {
  if (err?.data && typeof err.data === 'object') return err.data;
  try {
    const parsed = JSON.parse(err?.message || '');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

/** A readable message from a thrown API error. */
export const errorText = (err, fallback = 'Something went wrong.') => {
  const raw = err?.message;
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') return parsed;
    if (parsed?.error) {
      return Array.isArray(parsed.error) ? parsed.error.join(' ') : String(parsed.error);
    }
    const first = Object.values(parsed || {})[0];
    return Array.isArray(first) ? first.join(' ') : String(first || fallback);
  } catch {
    return raw;
  }
};
