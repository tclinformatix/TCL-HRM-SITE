import { PLANNING_BASE, getHeaders, handleApiError } from '../../_shared/planningApi'

/**
 * Calendars API client (working-time). Actions verified against calendar_feature/views.py.
 * Lists require company_id; detail (get-calendar) returns nested workdays/holidays/shifts.
 */

const BASE = `${PLANNING_BASE}/calendars`
const qs = (params = {}) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => (v ?? '') !== '' && p.set(k, String(v)))
  const s = p.toString()
  return s ? `?${s}` : ''
}
const GET = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError)
const POST = (url, body) => fetch(url, {
 method: 'POST',
headers: getHeaders(),
body: JSON.stringify(body ?? {}) 
}).then(handleApiError)
const PATCH = (url, body) => fetch(url, {
 method: 'PATCH',
headers: getHeaders(),
body: JSON.stringify(body ?? {}) 
}).then(handleApiError)
const DELETE = (url) => fetch(url, {
 method: 'DELETE',
headers: getHeaders() 
}).then(handleApiError)

export const calendarApi = {
  utils: () => GET(`${BASE}/utils/`),
  list: (companyId, filters = {}) => GET(`${BASE}/fetch-calendars/${qs({
 company_id: companyId,
...filters 
})}`),
  get: (id) => GET(`${BASE}/${id}/get-calendar/`),
  create: (data) => POST(`${BASE}/create-calendar/`, data),
  update: (id, data) => PATCH(`${BASE}/${id}/update-calendar/`, data),
  remove: (id) => DELETE(`${BASE}/${id}/delete-calendar/`),

  // Weekly template — bulk-replaces all 7 rows atomically.
  setWorkdays: (id, workdays) => POST(`${BASE}/${id}/set-workdays/`, { workdays }),

  // Holidays
  createHoliday: (id, data) => POST(`${BASE}/${id}/create-holiday/`, data),
  deleteHoliday: (id, holidayId) => DELETE(`${BASE}/${id}/delete-holiday/${holidayId}/`),
  importHolidays: (id, holidays) => POST(`${BASE}/${id}/import-holidays/`, holidays ? { holidays } : {}),

  // Shifts
  createShift: (id, data) => POST(`${BASE}/${id}/create-shift/`, data),
  deleteShift: (id, shiftId) => DELETE(`${BASE}/${id}/delete-shift/${shiftId}/`),

  // Working-days probe
  workingDays: (id, from, to) => GET(`${BASE}/${id}/working-days/${qs({
 from,
to 
})}`),

  history: (id) => GET(`${BASE}/${id}/get-calendar-history/`),
  modelHistory: () => GET(`${BASE}/get-calendar-model-history/`),
  holidayHistory: (holidayPk) => GET(`${BASE}/${holidayPk}/get-calendar-holiday-history/`),
  holidayModelHistory: () => GET(`${BASE}/get-calendar-holiday-model-history/`),
  shiftHistory: (shiftPk) => GET(`${BASE}/${shiftPk}/get-calendar-shift-history/`),
  shiftModelHistory: () => GET(`${BASE}/get-calendar-shift-model-history/`),
}
