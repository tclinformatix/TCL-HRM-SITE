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
  getUtils: (filters = {}) => GET(`${C}/material-reconciliation/utils/${qs(filters)}`),
  get: (id) => GET(`${C}/material-reconciliation/${id}/get/`),
  create: (data) => POST(`${C}/material-reconciliation/create/`, data),
  update: (id, data) => PATCH(`${C}/material-reconciliation/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/material-reconciliation/${id}/delete/`),
  getHistory: (id) => GET(`${C}/material-reconciliation/${id}/get-history/`),
  getModelHistory: (filters = {}) => GET(`${C}/material-reconciliation/get-model-history/${qs(filters)}`),
}

export const equipmentLogApi = {
  list: (filters = {}) => GET(`${C}/equipment-logs/fetch/${qs(filters)}`),
  getUtils: (filters = {}) => GET(`${C}/equipment-logs/utils/${qs(filters)}`),
  get: (id) => GET(`${C}/equipment-logs/${id}/get/`),
  create: (data) => POST(`${C}/equipment-logs/create/`, data),
  update: (id, data) => PATCH(`${C}/equipment-logs/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/equipment-logs/${id}/delete/`),
  getHistory: (id) => GET(`${C}/equipment-logs/${id}/get-history/`),
  getModelHistory: (filters = {}) => GET(`${C}/equipment-logs/get-model-history/${qs(filters)}`),
}

export const dprApi = {
  list: (filters = {}) => GET(`${C}/daily-progress-reports/fetch/${qs(filters)}`),
  getUtils: (filters = {}) => GET(`${C}/daily-progress-reports/utils/${qs(filters)}`),
  get: (id) => GET(`${C}/daily-progress-reports/${id}/get/`),
  create: (data) => POST(`${C}/daily-progress-reports/create/`, data),
  update: (id, data) => PATCH(`${C}/daily-progress-reports/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/daily-progress-reports/${id}/delete/`),
  submit: (id) => POST(`${C}/daily-progress-reports/${id}/submit/`, {}),
  approve: (id) => POST(`${C}/daily-progress-reports/${id}/approve/`, {}),
  getHistory: (id) => GET(`${C}/daily-progress-reports/${id}/get-history/`),
  getModelHistory: (filters = {}) => GET(`${C}/daily-progress-reports/get-model-history/${qs(filters)}`),

  // Lines endpoints
  getLines: (id, filters = {}) => GET(`${C}/daily-progress-reports/${id}/get-lines/${qs(filters)}`),
  addLine: (id, data) => POST(`${C}/daily-progress-reports/${id}/add-line/`, data),
  updateLine: (lineId, data) => PATCH(`${C}/daily-progress-reports/${lineId}/update-line/`, data),
  deleteLine: (lineId) => DELETE(`${C}/daily-progress-reports/${lineId}/delete-line/`),
  getLineHistory: (lineId) => GET(`${C}/daily-progress-reports/${lineId}/get-line-history/`),
  getLineModelHistory: (filters = {}) => GET(`${C}/daily-progress-reports/get-line-model-history/${qs(filters)}`),
}

export const productivityNormApi = {
  list: (filters = {}) => GET(`${C}/productivity-norms/fetch/${qs(filters)}`),
  getUtils: (filters = {}) => GET(`${C}/productivity-norms/utils/${qs(filters)}`),
  get: (id) => GET(`${C}/productivity-norms/${id}/details/`),
  create: (data) => POST(`${C}/productivity-norms/create/`, data),
  update: (id, data) => PATCH(`${C}/productivity-norms/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/productivity-norms/${id}/delete/`),
  getHistory: (id) => GET(`${C}/productivity-norms/${id}/get-history/`),
  getModelHistory: (filters = {}) => GET(`${C}/productivity-norms/get-model-history/${qs(filters)}`),
}

const LOOKUPS = `${C}/lookups`
export const lookupApi = {
  boqLines: (projectCodeOrId, search) => GET(`${LOOKUPS}/boq-lines/${qs({
    project: projectCodeOrId,
    search
  })}`),
}
