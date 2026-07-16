import { PM_BASE, getHeaders, handleApiError } from '../../../../_shared/planningApi'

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

export const materialReconciliationApi = {
  list: (filters = {}) => GET(`${C}/material-reconciliation/fetch/${qs(filters)}`),
  get: (id) => GET(`${C}/material-reconciliation/${id}/get/`),
  create: (data) => POST(`${C}/material-reconciliation/create/`, data),
  remove: (id) => DELETE(`${C}/material-reconciliation/${id}/delete/`),
}

export const equipmentLogApi = {
  list: (filters = {}) => GET(`${C}/equipment-logs/fetch/${qs(filters)}`),
  create: (data) => POST(`${C}/equipment-logs/create/`, data),
  update: (id, data) => PATCH(`${C}/equipment-logs/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/equipment-logs/${id}/delete/`),
}

export const dprApi = {
  list: (filters = {}) => GET(`${C}/daily-progress-reports/fetch/${qs(filters)}`),
  get: (id) => GET(`${C}/daily-progress-reports/${id}/get/`),
  create: (data) => POST(`${C}/daily-progress-reports/create/`, data),
  addLine: (id, data) => POST(`${C}/daily-progress-reports/${id}/add-line/`, data),
  submit: (id) => POST(`${C}/daily-progress-reports/${id}/submit/`, {}),
  approve: (id) => POST(`${C}/daily-progress-reports/${id}/approve/`, {}),
  remove: (id) => DELETE(`${C}/daily-progress-reports/${id}/delete/`),
}

export const productivityNormApi = {
  list: (filters = {}) => GET(`${C}/productivity-norms/fetch/${qs(filters)}`),
  create: (data) => POST(`${C}/productivity-norms/create/`, data),
  update: (id, data) => PATCH(`${C}/productivity-norms/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/productivity-norms/${id}/delete/`),
}

const LOOKUPS = `${C}/lookups`
export const lookupApi = {
  boqLines: (projectCodeOrId, search) => GET(`${LOOKUPS}/boq-lines/${qs({
    project: projectCodeOrId,
    search
  })}`),
}
