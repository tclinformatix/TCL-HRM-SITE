import BaseURL from '@/components/utils/BaseURL';
import { http, serializeParams } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';
import downloadBlobResponse from '@/utils/downloadBlob';
import {
  normalizeAttendanceDate,
  normalizeAttendanceRecord,
} from '../config/form.config';

const BASE_PATH = '/api/service_attendance/attendance-records';

const CAMEL_KEY_MAP = {
  companyId: 'company_id',
  locationId: 'location_id',
  departmentId: 'department_id',
  employeeId: 'employee_id',
  employeeStatus: 'employee_status',
  status_filter: 'status',
  startDate: 'start_date',
  endDate: 'end_date',
  trendDays: 'trend_days',
  pageSize: 'page_size',
};

const LIST_FILTER_KEY_MAP = {
  ...CAMEL_KEY_MAP,
  location: 'location_id',
  department: 'department_id',
};

const normalizeParams = (params = {}, keyMap = CAMEL_KEY_MAP) => {
  const out = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      const apiKey = keyMap[key] || key;
      out[apiKey] = val;
    }
  });
  return out;
};

/**
 * Shared authenticated blob downloader for all PDF / Excel attendance reports.
 * Uses authenticatedFetch (with automatic token refresh) + handleApiError + downloadBlobResponse.
 */
const downloadReportBlob = async (subPath, params, fallbackFilename) => {
  const fullUrl = `${BaseURL}${BASE_PATH}/${subPath}/${serializeParams(normalizeParams(params))}`;
  const response = await authenticatedFetch(fullUrl, { method: 'GET' });
  if (!response.ok) {
    await handleApiError(response);
  }
  return downloadBlobResponse(response, fallbackFilename);
};

const fetchList = async (params = {}) => {
  const normalized = normalizeParams(params, LIST_FILTER_KEY_MAP);
  const companyId = normalized.company_id;
  const resolvedDate = normalizeAttendanceDate(normalized.date);

  if (!companyId) {
    return {
      is_locked: false,
      paginated_data: { results: [], count: 0, total_pages: 1 },
      results: [],
      count: 0,
      total_pages: 1,
      summary: {},
    };
  }

  const queryParams = {
    ...normalized,
    company_id: companyId,
    date: resolvedDate,
    page: normalized.page || 1,
    page_size: normalized.page_size || 20,
  };

  const res = await http.get(`${BASE_PATH}/list-attendance-records/`, {
    params: queryParams,
  });

  const paginatedData = res?.paginated_data || {};
  const rawResults = Array.isArray(paginatedData.results)
    ? paginatedData.results
    : Array.isArray(res?.results)
    ? res.results
    : [];
  const normalizedResults = rawResults.map(normalizeAttendanceRecord);

  return {
    ...res,
    paginated_data: {
      ...paginatedData,
      results: normalizedResults,
    },
    results: normalizedResults,
    count: paginatedData.count ?? res?.count ?? normalizedResults.length,
    total_pages: paginatedData.total_pages ?? res?.total_pages ?? 1,
  };
};

const fetchDetail = (recordId, params = {}) => {
  if (!recordId) return Promise.resolve(null);
  return http.get(`${BASE_PATH}/${recordId}/detail/`, { params });
};

export const attendanceRecordApi = {
  basePath: BASE_PATH,

  getUtils: (params = {}) =>
    http.get(`${BASE_PATH}/utils/`, {
      params: normalizeParams(params),
    }),

  get: fetchList,

  list: fetchList,

  getById: fetchDetail,

  getDetail: fetchDetail,

  /**
   * Day-level analytics for the records page (deliberately excludes `status` filter).
   */
  getAnalytics: ({
    companyId,
    date,
    locationId,
    departmentId,
    employeeStatus,
    search,
    trendDays,
  } = {}) => {
    if (!companyId || !date) return Promise.resolve(null);
    return http.get(`${BASE_PATH}/analytics/`, {
      params: normalizeParams({
        companyId,
        date: normalizeAttendanceDate(date),
        locationId,
        departmentId,
        employeeStatus,
        search,
        trendDays,
      }),
    });
  },

  lock: ({ companyId, startDate, endDate }) =>
    http.patch(`${BASE_PATH}/lock-attendance/`, {
      company_id: companyId,
      start_date: startDate,
      end_date: endDate,
    }),

  unlock: ({ companyId, startDate, endDate }) =>
    http.patch(`${BASE_PATH}/unlock-attendance/`, {
      company_id: companyId,
      start_date: startDate,
      end_date: endDate,
    }),

  sync: ({ companyId, startDate, endDate, locationId = null }) =>
    http.post(`${BASE_PATH}/sync-biotime/`, {
      company_id: companyId,
      start_date: startDate,
      end_date: endDate,
      location_id: locationId || null,
    }),

  // ─── Employee JSON Reports ──────────────────────────────────────────────────
  employeeMonthlyReport: ({ employeeId, month, companyId }) =>
    http.get(`${BASE_PATH}/employee-monthly-report/`, {
      params: { employee_id: employeeId, month, company_id: companyId },
    }),

  employeeDailyReport: ({ employeeId, date, companyId }) =>
    http.get(`${BASE_PATH}/employee-daily-report/`, {
      params: { employee_id: employeeId, date, company_id: companyId },
    }),

  employeeWeeklyReport: ({ employeeId, date, companyId }) =>
    http.get(`${BASE_PATH}/employee-weekly-report/`, {
      params: { employee_id: employeeId, date, company_id: companyId },
    }),

  // ─── Employee Blob Reports ──────────────────────────────────────────────────
  employeeDailyPdf: ({ employeeId, date, companyId }) =>
    downloadReportBlob(
      'employee-daily-pdf',
      { employeeId, date, companyId },
      `employee_daily_report_${employeeId}_${date}.pdf`
    ),

  employeeDailyExcel: ({ employeeId, date, companyId }) =>
    downloadReportBlob(
      'employee-daily-excel',
      { employeeId, date, companyId },
      `employee_daily_report_${employeeId}_${date}.xlsx`
    ),

  employeeWeeklyPdf: ({ employeeId, date, companyId }) =>
    downloadReportBlob(
      'employee-weekly-pdf',
      { employeeId, date, companyId },
      `employee_weekly_report_${employeeId}_${date}.pdf`
    ),

  employeeWeeklyExcel: ({ employeeId, date, companyId }) =>
    downloadReportBlob(
      'employee-weekly-excel',
      { employeeId, date, companyId },
      `employee_weekly_report_${employeeId}_${date}.xlsx`
    ),

  employeeMonthlyPdf: ({ employeeId, date, companyId }) =>
    downloadReportBlob(
      'employee-monthly-pdf',
      { employeeId, date, companyId },
      `employee_monthly_report_${employeeId}_${date}.pdf`
    ),

  employeeMonthlyExcel: ({ employeeId, date, companyId }) =>
    downloadReportBlob(
      'employee-monthly-excel',
      { employeeId, date, companyId },
      `employee_monthly_report_${employeeId}_${date}.xlsx`
    ),

  employeeCustomRangePdf: ({
    employeeId,
    startDate,
    endDate,
    companyId,
    locationId,
    departmentId,
    status,
  }) =>
    downloadReportBlob(
      'employee-custom-range-pdf',
      { employeeId, startDate, endDate, companyId, locationId, departmentId, status },
      `employee_custom_range_report_${employeeId}_${startDate}_${endDate}.pdf`
    ),

  employeeCustomRangeExcel: ({
    employeeId,
    startDate,
    endDate,
    companyId,
    locationId,
    departmentId,
    status,
  }) =>
    downloadReportBlob(
      'employee-custom-range-excel',
      { employeeId, startDate, endDate, companyId, locationId, departmentId, status },
      `employee_custom_range_report_${employeeId}_${startDate}_${endDate}.xlsx`
    ),

  // ─── Company Blob Reports ───────────────────────────────────────────────────
  companyCustomRangePdf: ({
    startDate,
    endDate,
    companyId,
    locationId,
    departmentId,
    status,
  }) =>
    downloadReportBlob(
      'company-custom-range-pdf',
      { startDate, endDate, companyId, locationId, departmentId, status },
      `company_custom_range_report_${startDate}_${endDate}.pdf`
    ),

  companyCustomRangeExcel: ({
    startDate,
    endDate,
    companyId,
    locationId,
    departmentId,
    status,
  }) =>
    downloadReportBlob(
      'company-custom-range-excel',
      { startDate, endDate, companyId, locationId, departmentId, status },
      `company_custom_range_report_${startDate}_${endDate}.xlsx`
    ),

  companyDailyPdf: ({ date, companyId, locationId, departmentId, status, search }) =>
    downloadReportBlob(
      'company-daily-pdf',
      { date, companyId, locationId, departmentId, status, search },
      `company_daily_report_${date}.pdf`
    ),

  companyDailyExcel: ({ date, companyId, locationId, departmentId, status, search }) =>
    downloadReportBlob(
      'company-daily-excel',
      { date, companyId, locationId, departmentId, status, search },
      `company_daily_report_${date}.xlsx`
    ),

  companyMonthlyPdf: ({ date, companyId, locationId, departmentId, status, search }) =>
    downloadReportBlob(
      'company-monthly-calendar-pdf',
      { date, companyId, locationId, departmentId, status, search },
      `company_monthly_report_${date}.pdf`
    ),

  companyMonthlyExcel: ({ date, companyId, locationId, departmentId, status, search }) =>
    downloadReportBlob(
      'company-monthly-summary-excel',
      { date, companyId, locationId, departmentId, status, search },
      `company_monthly_report_${date}.xlsx`
    ),

  companyMonthlySummaryPdf: ({ date, companyId, locationId, departmentId, status }) =>
    downloadReportBlob(
      'company-monthly-summary-pdf',
      { date, companyId, locationId, departmentId, status },
      `company_monthly_summary_report_${date}.pdf`
    ),

  companyMonthlySummaryExcel: ({ date, companyId, locationId, departmentId, status }) =>
    downloadReportBlob(
      'company-monthly-summary-excel',
      { date, companyId, locationId, departmentId, status },
      `company_monthly_summary_report_${date}.xlsx`
    ),

  companyMonthlyCalendarPdf: ({ date, companyId, locationId, departmentId, status }) =>
    downloadReportBlob(
      'company-monthly-calendar-pdf',
      { date, companyId, locationId, departmentId, status },
      `company_monthly_calendar_report_${date}.pdf`
    ),

  /**
   * Queues the company monthly calendar Excel workbook (202 JSON, delivered via notification).
   */
  companyMonthlyCalendarExcel: async ({
    date,
    companyId,
    locationId,
    departmentId,
    status,
  }) => {
    const body = await http.get(`${BASE_PATH}/company-monthly-calendar-excel/`, {
      params: normalizeParams({ date, companyId, locationId, departmentId, status }),
    });
    const detail =
      body?.detail ||
      'Your report is being generated. You will receive a notification when it is ready.';
    return { queued: true, detail };
  },

  // ─── Health & Audit History ─────────────────────────────────────────────────
  getIngestHealth: () => http.get(`${BASE_PATH}/ingest-health/`),

  getHistory: (pk = null) =>
    http.get(pk ? `${BASE_PATH}/${pk}/history/` : `${BASE_PATH}/model-history/`),

  getModelHistory: () => http.get(`${BASE_PATH}/model-history/`),
};

export default attendanceRecordApi;
