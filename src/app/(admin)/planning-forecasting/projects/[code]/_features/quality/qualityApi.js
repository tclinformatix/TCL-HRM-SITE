import { PM_BASE, getHeaders, handleApiError } from '../../../../_shared/planningApi'

/**
 * Quality API (defects + NCRs + inspections + KPIs). Verified against quality_feature/views.py.
 * Base path /api/project-management/quality/... Defects/NCRs/inspections are company-scoped (+ optional
 * generic entity_type/entity_id). Defect transition body = { status: <target> }.
 */

const QL = `${PM_BASE}/quality`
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

const DEFECTS = `${QL}/defects`
const INSPECTIONS = `${QL}/inspections`
const NCRS = `${QL}/ncrs`
const KPIS = `${QL}/kpis`

export const defectApi = {
  list: (projectCode, filters = {}) => GET(`${DEFECTS}/fetch-defects/${qs({
 project: projectCode,
...filters 
})}`),
  get: (id) => GET(`${DEFECTS}/${id}/get-defect/`),
  create: (data) => POST(`${DEFECTS}/create-defect/`, data),
  update: (id, data) => PATCH(`${DEFECTS}/${id}/update-defect/`, data),
  transition: (id, status) => POST(`${DEFECTS}/${id}/transition/`, { status }),
  remove: (id) => DELETE(`${DEFECTS}/${id}/delete-defect/`),
  utils: (projectCode) => GET(`${DEFECTS}/utils/${qs({ project: projectCode })}`),
  history: (id) => GET(`${DEFECTS}/${id}/get-defect-history/`),
  modelHistory: (projectCode) => GET(`${DEFECTS}/get-defect-model-history/${projectCode ? qs({ project_code: projectCode }) : ''}`),
}

export const inspectionApi = {
  list: (companyId, filters = {}) => GET(`${INSPECTIONS}/fetch-inspections/${qs({
 company_id: companyId,
...filters 
})}`),
  create: (data) => POST(`${INSPECTIONS}/create-inspection/`, data),
}

export const ncrApi = {
  list: (projectCode, filters = {}) => GET(`${NCRS}/fetch-ncrs/${qs({
 project: projectCode,
...filters 
})}`),
  get: (id) => GET(`${NCRS}/${id}/get-ncr/`),
  create: (data) => POST(`${NCRS}/create-ncr/`, data),
  update: (id, data) => PATCH(`${NCRS}/${id}/update-ncr/`, data),
  submitDisposition: (id, data) => POST(`${NCRS}/${id}/submit-disposition/`, data),
  close: (id) => POST(`${NCRS}/${id}/close/`),
  utils: (projectCode) => GET(`${NCRS}/utils/${qs({ project_code: projectCode })}`),
  remove: (id) => DELETE(`${NCRS}/${id}/delete-ncr/`),
  history: (id) => GET(`${NCRS}/${id}/get-ncr-history/`),
  modelHistory: (projectCode) => GET(`${NCRS}/get-ncr-model-history/${projectCode ? qs({ project_code: projectCode }) : ''}`),
}

export const qualityKpiApi = {
  fetch: (projectCode, filters = {}) => GET(`${KPIS}/fetch-kpis/${qs({
 project: projectCode,
...filters 
})}`),
  compute: (data) => POST(`${KPIS}/compute/`, data),
  costOfNonconformance: (companyId, projectCode) => GET(`${KPIS}/cost-of-nonconformance/${qs({
 company_id: companyId,
project: projectCode 
})}`),
}
