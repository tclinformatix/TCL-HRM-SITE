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

export { toPagination }

export const wipApi = {
  balances: (projectCode) => GET(`${W}/fetch-balances/${qs({ project_code: projectCode })}`),
  ledger: (filters = {}) => GET(`${W}/fetch-ledger/${qs(filters)}`),
  analytics: (projectCode) => GET(`${W}/analytics/${qs({ project_code: projectCode })}`),
  report: (filters = {}) => GET(`${W}/wip-report/${qs(filters)}`),

  // Relief documents (Dr COGS / Cr WIP)
  reliefs: (filters = {}) => GET(`${W}/fetch-reliefs/${qs(filters)}`),
  getRelief: (id) => GET(`${W}/${id}/get-relief/`),
  createRelief: (data) => POST(`${W}/create-relief/`, data),
  removeRelief: (id) => DELETE(`${W}/${id}/delete-relief/`),
  submitRelief: (id) => POST(`${W}/${id}/submit-relief/`, {}),
  reverseRelief: (id) => POST(`${W}/${id}/reverse-relief/`, {}),
}
