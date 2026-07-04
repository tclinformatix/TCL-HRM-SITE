import { PLANNING_BASE, getHeaders, handleApiError } from '../../_shared/planningApi'

/**
 * Scope Management API (baselines + deliverables + scope items + change requests).
 * Verified against scope_feature/views.py + scope_serializer.py. Lists filter by `project`
 * (= project_code). Baselines are signatory-gated (submit → freeze). get-baseline returns
 * nested `deliverables` + `scope_items`.
 */

const qs = (params = {}) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => (v ?? '') !== '' && p.set(k, String(v)))
  const s = p.toString()
  return s ? `?${s}` : ''
}
const GET = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError)
const POST = (url, body) => fetch(url, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body ?? {}) }).then(handleApiError)
const PATCH = (url, body) => fetch(url, { method: 'PATCH', headers: getHeaders(), body: JSON.stringify(body ?? {}) }).then(handleApiError)
const DELETE = (url) => fetch(url, { method: 'DELETE', headers: getHeaders() }).then(handleApiError)

const SCOPE = `${PLANNING_BASE}/scope`
const DELIVERABLES = `${PLANNING_BASE}/deliverables`
const ITEMS = `${PLANNING_BASE}/scope-items`
const CRS = `${PLANNING_BASE}/scope-change-requests`

export const scopeApi = {
  // Baselines
  getUtils: (companyId) => {
    const p = new URLSearchParams()
    if (companyId) p.set('company_id', companyId)
    const s = p.toString()
    return GET(`${SCOPE}/utils/${s ? `?${s}` : ''}`)
  },
  listBaselines: (projectCode, filters = {}) => GET(`${SCOPE}/fetch-baselines/${qs({ project: projectCode, ...filters })}`),
  getBaseline: (id) => GET(`${SCOPE}/${id}/get-baseline/`),
  createBaseline: (data) => POST(`${SCOPE}/create-baseline/`, data),
  updateBaseline: (id, data) => PATCH(`${SCOPE}/${id}/update-baseline/`, data),
  removeBaseline: (id) => DELETE(`${SCOPE}/${id}/delete-baseline/`),
  submitBaseline: (id) => POST(`${SCOPE}/${id}/submit/`, {}),
  freezeBaseline: (id) => POST(`${SCOPE}/${id}/freeze/`, {}),
  setCurrent: (id) => POST(`${SCOPE}/${id}/set-current/`, {}),
  baselineHistory: (id) => GET(`${SCOPE}/${id}/get-baseline-history/`),
  baselineModelHistory: () => GET(`${SCOPE}/get-baseline-model-history/`),

  // Deliverables (draft baseline only)
  createDeliverable: (data) => POST(`${DELIVERABLES}/create-deliverable/`, data),
  updateDeliverable: (id, data) => PATCH(`${DELIVERABLES}/${id}/update-deliverable/`, data),
  removeDeliverable: (id) => DELETE(`${DELIVERABLES}/${id}/delete-deliverable/`),
  deliverableHistory: (id) => GET(`${DELIVERABLES}/${id}/get-deliverable-history/`),
  deliverableModelHistory: () => GET(`${DELIVERABLES}/get-deliverable-model-history/`),

  // Scope items (draft baseline only)
  createScopeItem: (data) => POST(`${ITEMS}/create-scope-item/`, data),
  updateScopeItem: (id, data) => PATCH(`${ITEMS}/${id}/update-scope-item/`, data),
  removeScopeItem: (id) => DELETE(`${ITEMS}/${id}/delete-scope-item/`),
  scopeItemHistory: (id) => GET(`${ITEMS}/${id}/get-scope-item-history/`),
  scopeItemModelHistory: () => GET(`${ITEMS}/get-scope-item-model-history/`),

  // Change requests
  listCRs: (projectCode, filters = {}) => GET(`${CRS}/fetch-change-requests/${qs({ project: projectCode, ...filters })}`),
  getCR: (id) => GET(`${CRS}/${id}/get-change-request/`),
  createCR: (data) => POST(`${CRS}/create-change-request/`, data),
  updateCR: (id, data) => PATCH(`${CRS}/${id}/update-change-request/`, data),
  addCRLine: (id, data) => POST(`${CRS}/${id}/add-line/`, data),
  submitCR: (id) => POST(`${CRS}/${id}/submit/`, {}),
  crHistory: (id) => GET(`${CRS}/${id}/get-change-request-history/`),
  crModelHistory: () => GET(`${CRS}/get-change-request-model-history/`),
}
