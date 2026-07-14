import { PLANNING_BASE, getHeaders, handleApiError } from '../../_shared/planningApi'

/**
 * Structure (Project Definition) API client — Portfolios, Programs, Business Units, Categories,
 * Strategic Goals and Planning Templates. Action names are the backend's `<verb>-<noun>` (verified
 * against project_definition/views.py). All lists require `company_id`; create bodies carry `company`.
 */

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

// ── Portfolios ────────────────────────────────────────────────────────────────
const PORTFOLIOS = `${PLANNING_BASE}/portfolios`
export const portfolioApi = {
  list: (companyId, filters = {}) => GET(`${PORTFOLIOS}/fetch-portfolios/${qs({
 company_id: companyId,
...filters 
})}`),
  utils: (params = {}) => GET(`${PORTFOLIOS}/utils/${qs(params)}`),
  get: (id) => GET(`${PORTFOLIOS}/${id}/get-portfolio/`),
  create: (data) => POST(`${PORTFOLIOS}/create-portfolio/`, data),
  update: (id, data) => PATCH(`${PORTFOLIOS}/${id}/update-portfolio/`, data),
  remove: (id) => DELETE(`${PORTFOLIOS}/${id}/delete-portfolio/`),
  health: (id) => GET(`${PORTFOLIOS}/${id}/get-health/`),
  history: (id) => GET(`${PORTFOLIOS}/${id}/get-portfolio-history/`),
  modelHistory: () => GET(`${PORTFOLIOS}/get-portfolio-model-history/`),
}

// ── Programs ──────────────────────────────────────────────────────────────────
const PROGRAMS = `${PLANNING_BASE}/programs`
export const programApi = {
  list: (companyId, filters = {}) => GET(`${PROGRAMS}/fetch-programs/${qs({
 company_id: companyId,
...filters 
})}`),
  utils: (params = {}) => GET(`${PROGRAMS}/utils/${qs(params)}`),
  get: (id) => GET(`${PROGRAMS}/${id}/get-program/`),
  create: (data) => POST(`${PROGRAMS}/create-program/`, data),
  update: (id, data) => PATCH(`${PROGRAMS}/${id}/update-program/`, data),
  remove: (id) => DELETE(`${PROGRAMS}/${id}/delete-program/`),
  attachProject: (id, projectCode, sortOrder = 0) => POST(`${PROGRAMS}/${id}/attach-project/`, {
 project_code: projectCode,
sort_order: sortOrder 
}),
  detachProject: (id, projectCode) => POST(`${PROGRAMS}/${id}/detach-project/`, { project_code: projectCode }),
  history: (id) => GET(`${PROGRAMS}/${id}/get-program-history/`),
  modelHistory: () => GET(`${PROGRAMS}/get-program-model-history/`),
}

// ── Reference data (Business Units / Categories / Strategic Goals) ──────────────
const refClient = (base, noun) => ({
  list: (companyId, filters = {}) => GET(`${base}/fetch-${noun}s/${qs({
 company_id: companyId,
...filters 
})}`),
  get: (id) => GET(`${base}/${id}/get-${noun}/`),
  create: (data) => POST(`${base}/create-${noun}/`, data),
  update: (id, data) => PATCH(`${base}/${id}/update-${noun}/`, data),
  remove: (id) => DELETE(`${base}/${id}/delete-${noun}/`),
})

export const businessUnitApi = refClient(`${PLANNING_BASE}/business-units`, 'business-unit')
businessUnitApi.utils = (params = {}) => GET(`${PLANNING_BASE}/business-units/utils/${qs(params)}`)
businessUnitApi.history = (id) => GET(`${PLANNING_BASE}/business-units/${id}/get-business-unit-history/`)
businessUnitApi.modelHistory = () => GET(`${PLANNING_BASE}/business-units/get-business-unit-model-history/`)
export const categoryApi = refClient(`${PLANNING_BASE}/categories`, 'categorie') // fetch-categories / get-category handled below

// `categories` pluralization is irregular (fetch-categories, get-category). Override the two odd ones.
const CATEGORIES = `${PLANNING_BASE}/categories`
categoryApi.list = (companyId, filters = {}) => GET(`${CATEGORIES}/fetch-categories/${qs({
 company_id: companyId,
...filters 
})}`)
categoryApi.get = (id) => GET(`${CATEGORIES}/${id}/get-category/`)
categoryApi.create = (data) => POST(`${CATEGORIES}/create-category/`, data)
categoryApi.update = (id, data) => PATCH(`${CATEGORIES}/${id}/update-category/`, data)
categoryApi.remove = (id) => DELETE(`${CATEGORIES}/${id}/delete-category/`)
categoryApi.utils = (params = {}) => GET(`${CATEGORIES}/utils/${qs(params)}`)
categoryApi.history = (id) => GET(`${CATEGORIES}/${id}/get-category-history/`)
categoryApi.modelHistory = () => GET(`${CATEGORIES}/get-category-model-history/`)

export const strategicGoalApi = refClient(`${PLANNING_BASE}/strategic-goals`, 'strategic-goal')
strategicGoalApi.utils = (params = {}) => GET(`${PLANNING_BASE}/strategic-goals/utils/${qs(params)}`)
strategicGoalApi.history = (id) => GET(`${PLANNING_BASE}/strategic-goals/${id}/get-strategic-goal-history/`)
strategicGoalApi.modelHistory = () => GET(`${PLANNING_BASE}/strategic-goals/get-strategic-goal-model-history/`)

// ── Planning Templates ──────────────────────────────────────────────────────────
const TEMPLATES = `${PLANNING_BASE}/templates`
export const templateApi = {
  list: (companyId, filters = {}) => GET(`${TEMPLATES}/fetch-templates/${qs({
 company_id: companyId,
...filters 
})}`),
  get: (id) => GET(`${TEMPLATES}/${id}/get-template/`),
  create: (data) => POST(`${TEMPLATES}/create-template/`, data),
  update: (id, data) => PATCH(`${TEMPLATES}/${id}/update-template/`, data),
  remove: (id) => DELETE(`${TEMPLATES}/${id}/delete-template/`),
  addItem: (id, data) => POST(`${TEMPLATES}/${id}/add-item/`, data),
  deleteItem: (id, itemId) => DELETE(`${TEMPLATES}/${id}/delete-item/${itemId}/`),
  utils: (params = {}) => GET(`${TEMPLATES}/utils/${qs(params)}`),
  history: (id) => GET(`${TEMPLATES}/${id}/get-template-history/`),
  modelHistory: () => GET(`${TEMPLATES}/get-template-model-history/`),
}
