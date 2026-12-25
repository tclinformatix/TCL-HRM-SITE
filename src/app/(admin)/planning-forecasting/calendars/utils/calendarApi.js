import { createCrudApi } from '@/core'
import { PLANNING_PATH, unwrapPlanningRecord } from '../../_shared/planningApi'

/**
 * Calendars API client (working-time). Backed by `erpHttp` via `createCrudApi`.
 * Lists require company_id; detail (`get-calendar`) returns nested workdays/holidays/shifts.
 */
export const CALENDAR_BASE_PATH = `${PLANNING_PATH}/calendars`

const baseApi = createCrudApi(CALENDAR_BASE_PATH, {
  service: 'erp',
  companyParamKey: 'company_id',
  defaultPageSize: 10,
  listPath: '/fetch-calendars/',
  detailPath: '/get-calendar/',
  utilsPath: '/utils/',
  createPath: '/create-calendar/',
  updatePath: '/update-calendar/',
  deletePath: '/delete-calendar/',
  historyPath: '/get-calendar-history/',
  modelHistoryPath: '/get-calendar-model-history/',
  custom: ({ base, http, normalizeParams }) => ({
    // Unwrap detail payload whether backend returns flat object or `{ data: {...} }`
    getById: async (id, params = {}) =>
      unwrapPlanningRecord(
        await http.get(`${base}/${id}/get-calendar/`, { params: normalizeParams(params) })
      ),

    // Weekly template — bulk-replaces all 7 rows atomically
    setWorkdays: (id, workdays) => http.post(`${base}/${id}/set-workdays/`, { workdays }),

    // Holidays
    createHoliday: (id, data) => http.post(`${base}/${id}/create-holiday/`, data),
    deleteHoliday: (id, holidayId) => http.delete(`${base}/${id}/delete-holiday/${holidayId}/`),
    importHolidays: (id, holidays) =>
      http.post(`${base}/${id}/import-holidays/`, holidays ? { holidays } : {}),

    // Shifts
    createShift: (id, data) => http.post(`${base}/${id}/create-shift/`, data),
    deleteShift: (id, shiftId) => http.delete(`${base}/${id}/delete-shift/${shiftId}/`),

    // Working-days probe
    workingDays: (id, from, to) =>
      http.get(`${base}/${id}/working-days/`, { params: normalizeParams({ from, to }) }),

    // Child audit history
    holidayHistory: (holidayPk) => http.get(`${base}/${holidayPk}/get-calendar-holiday-history/`),
    holidayModelHistory: () => http.get(`${base}/get-calendar-holiday-model-history/`),
    shiftHistory: (shiftPk) => http.get(`${base}/${shiftPk}/get-calendar-shift-history/`),
    shiftModelHistory: () => http.get(`${base}/get-calendar-shift-model-history/`),
  }),
})

export const calendarApi = {
  ...baseApi,
  // Backward-compatible aliases
  utils: baseApi.getUtils,
  list: (companyId, filters = {}) => baseApi.get({ company_id: companyId, ...filters }),
  remove: baseApi.delete,
  history: baseApi.getHistory,
  modelHistory: baseApi.getModelHistory,
}

export default calendarApi
