import { http, normalizeParams } from '@/utils/httpClient';
import { createBulkApi } from '@/core';
import BaseURL from '@/components/utils/BaseURL';
import { todayDhaka } from '@/utils/dhakaDate';
import { parseTimeHHmm } from '../config/form.config';

const BASE_PATH = '/api/service_attendance/manual-attendance';

/**
 * Extracts a clean user-facing error message from Django DRF ErrorDetail strings.
 */
export function formatManualAttendanceError(err, fallback = 'API request failed') {
  const raw =
    err?.response?.data?.error ||
    err?.response?.data?.detail ||
    err?.detail ||
    err?.message ||
    fallback;
  const nonFieldMatch = String(raw).match(/non_field_errors.*?string='([^']+)'/);
  return nonFieldMatch ? nonFieldMatch[1] : String(raw);
}

/**
 * Normalizes the custom `/list-employees/` nested paginated_data envelope
 * into the standard DRF `{ results, count, total_pages, current_page, previous, next }` contract.
 */
export function mapManualAttendanceResponse(res, selectedDate) {
  const pag = res?.paginated_data || {};
  const employees = Array.isArray(pag.results)
    ? pag.results
    : Array.isArray(res?.results)
    ? res.results
    : [];

  const results = employees.map((emp) => {
    const att = emp.attendance_record;
    const hasExisting = Boolean(att?.id);

    return {
      id: att?.id || emp.employee_id,
      date: selectedDate,
      employee_id: emp.employee_id,
      employee_name: emp.full_name,
      designation: emp.designation?.title || 'Not Assigned',
      department: emp.department?.name || 'Not Assigned',
      location: emp.location?.name || res?.location?.name || 'Not Assigned',
      company: res?.company?.name || 'Not Assigned',
      status: att?.status || (emp.is_holiday ? 'holiday' : 'absent'),
      check_in_time: att?.check_in_time ? parseTimeHHmm(att.check_in_time) : '',
      check_out_time: att?.check_out_time ? parseTimeHHmm(att.check_out_time) : '',
      check_in_location: att?.check_in_location || '',
      check_out_location: att?.check_out_location || '',
      workhours: att?.workhours || 0,
      overtime_hours: att?.overtime_hours || 0,
      manually_attendance_notes: att?.manually_attendance_notes || '',
      existing_record: hasExisting,
      is_locked: Boolean(att?.is_locked),
      leave_id: att?.leave?.id || null,
      original_leave_id: att?.leave?.id || null,
      leave_type_name: att?.leave?.leave_type_name || '',
      applied_for_leave: Boolean(att?.leave_details?.applied_for_leave),
      leave_link: att?.leave_details?.link || '',
      applied_for_regularization: Boolean(att?.regularization_details?.applied_for_regularization),
      regularization_link: att?.regularization_details?.link || '',
      employee_eligible_leave_policies: emp.employee_eligible_leave_policies || [],
    };
  });

  return {
    results,
    count: pag.count ?? results.length,
    total_pages: pag.total_pages ?? 1,
    current_page: pag.current_page ?? 1,
    previous: pag.previous ?? null,
    next: pag.next ?? null,
  };
}

const fetchListEmployees = async (params = {}) => {
  const companyId = params.company_id ?? params.companyId;
  const date = params.date === null ? null : params.date || todayDhaka();

  if (!companyId || !date) {
    return {
      results: [],
      count: 0,
      total_pages: 1,
      current_page: 1,
      previous: null,
      next: null,
    };
  }

  const queryParams = normalizeParams(
    { ...params, company_id: companyId, date },
    { omitKeys: ['companyId', 'pageSize', 'search'] }
  );
  if (params.pageSize !== undefined && params.page_size === undefined) {
    queryParams.page_size = params.pageSize;
  }

  const res = await http.get(`${BASE_PATH}/list-employees/`, { params: queryParams });
  return mapManualAttendanceResponse(res, date);
};

export const manualAttendanceApi = {
  basePath: BASE_PATH,

  getUtils: (params = {}) =>
    http.get(`${BASE_PATH}/utils/`, {
      params: normalizeParams(params),
    }),

  get: fetchListEmployees,

  list: fetchListEmployees,

  create: (data) => http.post(`${BASE_PATH}/create/`, data),

  update: (idOrPayload, maybePayload) => {
    const payload = maybePayload !== undefined ? maybePayload : idOrPayload;
    return http.patch(`${BASE_PATH}/update/`, payload);
  },

  bulkUpdate: (data) => http.patch(`${BASE_PATH}/bulk-update/`, data),

  getHistory: (pk = null) =>
    http.get(pk ? `${BASE_PATH}/${pk}/history/` : `${BASE_PATH}/model-history/`),

  // Several days of ONE employee, each with its own values, saved all-or-nothing.
  // On a 400 the thrown error carries `rowErrors` ([{ date, error }]) so the
  // editor can point at the failing days.
  employeeBulkSave: async (data) => {
    try {
      return await http.patch(`${BASE_PATH}/employee-bulk-save/`, data);
    } catch (err) {
      let body = null;
      try {
        body = JSON.parse(err.message);
      } catch {
        // non-JSON error message, rethrow as-is
      }
      if (body && typeof body === 'object') {
        const rowErrors = Array.isArray(body.errors) ? body.errors : [];
        const wrapped = new Error(
          body.error ||
            body.detail ||
            (rowErrors.length ? `${rowErrors.length} day(s) could not be saved` : 'Failed to save attendance')
        );
        wrapped.rowErrors = rowErrors;
        throw wrapped;
      }
      throw err;
    }
  },

  getModelHistory: () => http.get(`${BASE_PATH}/model-history/`),
};

/** Bulk upload through the shared bulk engine (Excel / CSV / JSON). */
export const manualAttendanceBulkApi = createBulkApi(`${BASE_PATH}/bulk`, BaseURL);

export default manualAttendanceApi;
