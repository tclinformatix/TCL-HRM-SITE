import { PM_BASE, getHeaders, handleApiError, toPagination } from '../../../../_shared/planningApi'

const C = `${PM_BASE}/construction`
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

const PACKAGES = `${C}/subcontract-packages`

export const subcontractPackageApi = {
  list: (filters = {}) => GET(`${PACKAGES}/fetch-packages/${qs(filters)}`),
  getUtils: (filters = {}) => GET(`${PACKAGES}/utils/${qs(filters)}`),
  get: (id) => GET(`${PACKAGES}/${id}/get-package/`),
  create: (data) => POST(`${PACKAGES}/create-package/`, data),
  update: (id, data) => PATCH(`${PACKAGES}/${id}/update-package/`, data),
  remove: (id) => DELETE(`${PACKAGES}/${id}/delete-package/`),
  award: (id) => POST(`${PACKAGES}/${id}/award-package/`, {}),
  getHistory: (id) => GET(`${PACKAGES}/${id}/get-package-history/`),
  getModelHistory: (filters = {}) => GET(`${PACKAGES}/get-package-model-history/${qs(filters)}`),
  // Lines endpoints
  fetchLines: (packageId, filters = {}) => GET(`${PACKAGES}/${packageId}/fetch-lines/${qs(filters)}`),
  addLine: (id, data) => POST(`${PACKAGES}/${id}/add-line/`, data),
  updateLine: (lineId, data) => PATCH(`${PACKAGES}/${lineId}/update-line/`, data),
  deleteLine: (lineId) => DELETE(`${PACKAGES}/${lineId}/delete-line/`),
  getLineHistory: (lineId) => GET(`${PACKAGES}/${lineId}/get-line-history/`),
  getLineModelHistory: (filters = {}) => GET(`${PACKAGES}/get-line-model-history/${qs(filters)}`),
}
