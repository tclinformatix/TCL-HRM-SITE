import { erpHttp, normalizeParams } from '@/core'
import { PLANNING_PATH } from '../../_shared/planningApi'

/**
 * Structure (Project Definition) API client — Portfolios, Programs, Business Units, Categories,
 * Strategic Goals and Planning Templates. Action names are the backend's `<verb>-<noun>` (verified
 * against project_definition/views.py). All lists require `company_id`; create bodies carry `company`.
 */

const GET = (path, params) =>
  erpHttp.get(path, params ? { params: normalizeParams(params) } : undefined)
const POST = (path, body) => erpHttp.post(path, body ?? {})
const PATCH = (path, body) => erpHttp.patch(path, body ?? {})
const DELETE = (path) => erpHttp.delete(path)

// ── Portfolios ────────────────────────────────────────────────────────────────
const PORTFOLIOS = `${PLANNING_PATH}/portfolios`
export const portfolioApi = {
  list: (companyId, filters = {}) =>
    GET(`${PORTFOLIOS}/fetch-portfolios/`, { company_id: companyId, ...filters }),
  utils: (params = {}) => GET(`${PORTFOLIOS}/utils/`, params),
  get: (id) => GET(`${PORTFOLIOS}/${id}/get-portfolio/`),
  create: (data) => POST(`${PORTFOLIOS}/create-portfolio/`, data),
  update: (id, data) => PATCH(`${PORTFOLIOS}/${id}/update-portfolio/`, data),
  remove: (id) => DELETE(`${PORTFOLIOS}/${id}/delete-portfolio/`),
  health: (id) => GET(`${PORTFOLIOS}/${id}/get-health/`),
  history: (id) => GET(`${PORTFOLIOS}/${id}/get-portfolio-history/`),
  modelHistory: () => GET(`${PORTFOLIOS}/get-portfolio-model-history/`),
}

// ── Programs ──────────────────────────────────────────────────────────────────
const PROGRAMS = `${PLANNING_PATH}/programs`
export const programApi = {
  list: (companyId, filters = {}) =>
    GET(`${PROGRAMS}/fetch-programs/`, { company_id: companyId, ...filters }),
  utils: (params = {}) => GET(`${PROGRAMS}/utils/`, params),
  get: (id) => GET(`${PROGRAMS}/${id}/get-program/`),
  create: (data) => POST(`${PROGRAMS}/create-program/`, data),
  update: (id, data) => PATCH(`${PROGRAMS}/${id}/update-program/`, data),
  remove: (id) => DELETE(`${PROGRAMS}/${id}/delete-program/`),
  attachProject: (id, projectCode, sortOrder = 0) =>
    POST(`${PROGRAMS}/${id}/attach-project/`, {
      project_code: projectCode,
      sort_order: sortOrder,
    }),
  detachProject: (id, projectCode) =>
    POST(`${PROGRAMS}/${id}/detach-project/`, { project_code: projectCode }),
  history: (id) => GET(`${PROGRAMS}/${id}/get-program-history/`),
  modelHistory: () => GET(`${PROGRAMS}/get-program-model-history/`),
}

// ── Reference data (Business Units / Categories / Strategic Goals) ──────────────
const refClient = (base, noun) => ({
  list: (companyId, filters = {}) =>
    GET(`${base}/fetch-${noun}s/`, { company_id: companyId, ...filters }),
  get: (id) => GET(`${base}/${id}/get-${noun}/`),
  create: (data) => POST(`${base}/create-${noun}/`, data),
  update: (id, data) => PATCH(`${base}/${id}/update-${noun}/`, data),
  remove: (id) => DELETE(`${base}/${id}/delete-${noun}/`),
})

export const businessUnitApi = refClient(`${PLANNING_PATH}/business-units`, 'business-unit')
businessUnitApi.utils = (params = {}) => GET(`${PLANNING_PATH}/business-units/utils/`, params)
businessUnitApi.history = (id) => GET(`${PLANNING_PATH}/business-units/${id}/get-business-unit-history/`)
businessUnitApi.modelHistory = () => GET(`${PLANNING_PATH}/business-units/get-business-unit-model-history/`)

const CATEGORIES = `${PLANNING_PATH}/categories`
export const categoryApi = {
  list: (companyId, filters = {}) =>
    GET(`${CATEGORIES}/fetch-categories/`, { company_id: companyId, ...filters }),
  get: (id) => GET(`${CATEGORIES}/${id}/get-category/`),
  create: (data) => POST(`${CATEGORIES}/create-category/`, data),
  update: (id, data) => PATCH(`${CATEGORIES}/${id}/update-category/`, data),
  remove: (id) => DELETE(`${CATEGORIES}/${id}/delete-category/`),
  utils: (params = {}) => GET(`${CATEGORIES}/utils/`, params),
  history: (id) => GET(`${CATEGORIES}/${id}/get-category-history/`),
  modelHistory: () => GET(`${CATEGORIES}/get-category-model-history/`),
}

export const strategicGoalApi = refClient(`${PLANNING_PATH}/strategic-goals`, 'strategic-goal')
strategicGoalApi.utils = (params = {}) => GET(`${PLANNING_PATH}/strategic-goals/utils/`, params)
strategicGoalApi.history = (id) => GET(`${PLANNING_PATH}/strategic-goals/${id}/get-strategic-goal-history/`)
strategicGoalApi.modelHistory = () => GET(`${PLANNING_PATH}/strategic-goals/get-strategic-goal-model-history/`)

// ── Planning Templates ──────────────────────────────────────────────────────────
const TEMPLATES = `${PLANNING_PATH}/templates`
export const templateApi = {
  list: (companyId, filters = {}) =>
    GET(`${TEMPLATES}/fetch-templates/`, { company_id: companyId, ...filters }),
  get: (id) => GET(`${TEMPLATES}/${id}/get-template/`),
  create: (data) => POST(`${TEMPLATES}/create-template/`, data),
  update: (id, data) => PATCH(`${TEMPLATES}/${id}/update-template/`, data),
  remove: (id) => DELETE(`${TEMPLATES}/${id}/delete-template/`),
  addItem: (id, data) => POST(`${TEMPLATES}/${id}/add-item/`, data),
  deleteItem: (id, itemId) => DELETE(`${TEMPLATES}/${id}/delete-item/${itemId}/`),
  utils: (params = {}) => GET(`${TEMPLATES}/utils/`, params),
  history: (id) => GET(`${TEMPLATES}/${id}/get-template-history/`),
  modelHistory: () => GET(`${TEMPLATES}/get-template-model-history/`),
}
