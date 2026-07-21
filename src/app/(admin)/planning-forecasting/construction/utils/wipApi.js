import { PM_BASE, getHeaders, handleApiError, toPagination } from '../../_shared/planningApi'

/**
 * WIP API (balances + ledger + analytics + report + relief documents). Verified against
 * wip_feature/views.py. Base path /api/project-management/wip/...
 * Relief documents post GL (Dr COGS / Cr WIP) and are signatory-gated (submit→approve→reverse).
 * Reads filter by `project_code` (and `contract` for the report). Lists are FLAT-paginated.
 */

const W = `${PM_BASE}/wip`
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
const DELETE = (url) => fetch(url, {
  method: 'DELETE',
  headers: getHeaders()
}).then(handleApiError)
const PATCH = (url, body) => fetch(url, {
  method: 'PATCH',
  headers: getHeaders(),
  body: JSON.stringify(body ?? {})
}).then(handleApiError)

export { toPagination }

export const wipApi = {
  balances: (params = {}) => {
    const p = typeof params === 'string' ? { project_code: params } : params
    return GET(`${W}/fetch-balances/${qs(p)}`)
  },
  ledger: (filters = {}) => GET(`${W}/fetch-ledger/${qs(filters)}`),
  analytics: (params = {}) => {
    const p = typeof params === 'string' ? { project_code: params } : params
    return GET(`${W}/analytics/${qs(p)}`)
  },
  report: (filters = {}) => GET(`${W}/wip-report/${qs(filters)}`),

  // Relief documents (Dr COGS / Cr WIP)
  wipReliefUtils: (params = {}) => GET(`${W}/wip-relief-utils/${qs(params)}`),
  wipReportUtils: (params = {}) => GET(`${W}/wip-report-utils/${qs(params)}`),
  reliefs: (filters = {}) => GET(`${W}/fetch-reliefs/${qs(filters)}`),
  getRelief: (id) => GET(`${W}/${id}/get-relief/`),
  createRelief: (data) => POST(`${W}/create-relief/`, data),
  updateRelief: (id, data) => PATCH(`${W}/${id}/update-relief/`, data),
  removeRelief: (id) => DELETE(`${W}/${id}/delete-relief/`),
  submitRelief: (id) => POST(`${W}/${id}/submit-relief/`, {}),
  reverseRelief: (id) => POST(`${W}/${id}/reverse-relief/`, {}),
  getReliefHistory: (id) => GET(`${W}/${id}/get-relief-history/`),
  getReliefModelHistory: (filters = {}) => GET(`${W}/get-relief-model-history/${qs(filters)}`),
  getReliefLines: (id, params = {}) => GET(`${W}/${id}/get-relief-lines/${qs(params)}`),
  addReliefLine: (id, data) => POST(`${W}/${id}/add-relief-line/`, data),
  updateReliefLine: (lineId, data) => PATCH(`${W}/${lineId}/update-relief-line/`, data),
  deleteReliefLine: (lineId) => DELETE(`${W}/${lineId}/delete-relief-line/`),
  getReliefLineHistory: (lineId) => GET(`${W}/${lineId}/get-relief-line-history/`),
  getReliefLineModelHistory: (filters = {}) => GET(`${W}/get-relief-line-model-history/${qs(filters)}`),
}
