import { erpHttp, normalizeParams } from '@/core'
import {
  PM_PATH,
  toPlanningCompanyParams,
  unwrapPlanningRecord,
} from '../../_shared/planningApi'

/**
 * Resource Planning API (resources, teams, skills, assignments, capacity/heatmap, recommendations).
 * Migrated onto `erpHttp` with full backward compatibility for un-refactored Resource Pool hub tabs.
 * Base path: /api/project-management/resource-planning/...
 */

const RP = `${PM_PATH}/resource-planning`
export const RESOURCE_BASE_PATH = `${RP}/resources`

const RES = RESOURCE_BASE_PATH
const TEAMS = `${RP}/teams`
const SKILLS = `${RP}/skills`
const ASSIGN = `${RP}/assignments`
const CAP = `${RP}/capacity`
const RECO = `${RP}/recommendations`

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

const makeScopedUtils = (path) => {
  const fn = (companyIdOrParams = {}) =>
    erpHttp.get(path, { params: toPlanningCompanyParams(companyIdOrParams) })
  fn._scopeKey = `${erpHttp.baseUrl || ''}${path}`
  return fn
}

const getResourceUtils = makeScopedUtils(`${RES}/utils/`)
const getResourceSkillUtils = makeScopedUtils(`${RES}/resource-skills/utils/`)
const getResourceRateUtils = makeScopedUtils(`${RES}/resource-rates/utils/`)
const getResourceAvailabilityUtils = makeScopedUtils(`${RES}/resource-availability/utils/`)

export const resourceApi = {
  basePath: RESOURCE_BASE_PATH,
  list: (companyId, filters = {}) =>
    erpHttp.get(`${RES}/fetch-resources/`, {
      params: normalizeParams({ company_id: companyId, ...filters }),
    }),
  get: (id) => erpHttp.get(`${RES}/${id}/get-resource/`),
  getById: async (id) => unwrapPlanningRecord(await erpHttp.get(`${RES}/${id}/get-resource/`)),
  create: (data) => erpHttp.post(`${RES}/create-resource/`, data),
  registerFromSource: (data) => erpHttp.post(`${RES}/register-from-source/`, data),
  update: (id, data) => erpHttp.patch(`${RES}/${id}/update-resource/`, data),
  remove: (id) => erpHttp.delete(`${RES}/${id}/delete-resource/`),
  delete: (id) => erpHttp.delete(`${RES}/${id}/delete-resource/`),
  history: (id) => erpHttp.get(`${RES}/${id}/get-resource-history/`),
  getHistory: (id) => erpHttp.get(`${RES}/${id}/get-resource-history/`),
  modelHistory: () => erpHttp.get(`${RES}/get-resource-model-history/`),
  getModelHistory: () => erpHttp.get(`${RES}/get-resource-model-history/`),
  utils: getResourceUtils,
  getUtils: getResourceUtils,

  // Skills
  skills: (id) => erpHttp.get(`${RES}/${id}/skills/`),
  addSkill: (id, data) => erpHttp.post(`${RES}/${id}/add-skill/`, data),
  removeSkill: (id, rsId) => erpHttp.delete(`${RES}/${id}/remove-skill/${rsId}/`),
  updateSkill: (id, rsId, data) => erpHttp.patch(`${RES}/${id}/update-skill/${rsId}/`, data),
  skillMatrix: (companyId) =>
    erpHttp.get(`${RES}/skill-matrix/`, { params: toPlanningCompanyParams(companyId) }),
  skillHistory: (id) => erpHttp.get(`${RES}/${id}/get-skill-history/`),
  skillModelHistory: () => erpHttp.get(`${RES}/get-skill-model-history/`),
  skillUtils: getResourceSkillUtils,

  // Rates
  rates: (id) => erpHttp.get(`${RES}/${id}/rates/`),
  addRate: (id, data) => erpHttp.post(`${RES}/${id}/add-rate/`, data),
  updateRate: (id, rateId, data) => erpHttp.patch(`${RES}/${id}/update-rate/${rateId}/`, data),
  deleteRate: (id, rateId) => erpHttp.delete(`${RES}/${id}/delete-rate/${rateId}/`),
  rateHistory: (id) => erpHttp.get(`${RES}/${id}/get-rate-history/`),
  rateModelHistory: () => erpHttp.get(`${RES}/get-rate-model-history/`),
  rateUtils: getResourceRateUtils,

  // Availability
  availability: (id, from, to) =>
    erpHttp.get(`${RES}/${id}/availability/`, { params: normalizeParams({ from, to }) }),
  refreshAvailability: (id) => erpHttp.post(`${RES}/${id}/refresh-availability/`, {}),
  availabilityUtils: getResourceAvailabilityUtils,
  forecastAvailability: (companyId, params = {}) =>
    erpHttp.get(`${RES}/forecast-availability/`, {
      params: normalizeParams({ company_id: companyId, ...params }),
    }),
  shifts: (id) => erpHttp.get(`${RES}/${id}/shifts/`),
}

export const teamApi = {
  list: (companyId, filters = {}) =>
    erpHttp.get(`${TEAMS}/fetch-teams/`, {
      params: normalizeParams({ company_id: companyId, ...filters }),
    }),
  get: (id) => erpHttp.get(`${TEAMS}/${id}/get-team/`),
  create: (data) => erpHttp.post(`${TEAMS}/create-team/`, data),
  update: (id, data) => erpHttp.patch(`${TEAMS}/${id}/update-team/`, data),
  remove: (id) => erpHttp.delete(`${TEAMS}/${id}/delete-team/`),
  addMember: (id, data) => erpHttp.post(`${TEAMS}/${id}/add-member/`, data),
  removeMember: (id, memberId) => erpHttp.delete(`${TEAMS}/${id}/remove-member/${memberId}/`),
  utils: makeScopedUtils(`${TEAMS}/utils/`),
  history: (id) => erpHttp.get(`${TEAMS}/${id}/get-team-history/`),
  modelHistory: () => erpHttp.get(`${TEAMS}/get-team-model-history/`),
}

export const skillApi = {
  list: (companyId, filters = {}) =>
    erpHttp.get(`${SKILLS}/fetch-skills/`, {
      params: normalizeParams({ company_id: companyId, ...filters }),
    }),
  get: (id) => erpHttp.get(`${SKILLS}/${id}/get-skill/`),
  create: (data) => erpHttp.post(`${SKILLS}/create-skill/`, data),
  update: (id, data) => erpHttp.patch(`${SKILLS}/${id}/update-skill/`, data),
  remove: (id) => erpHttp.delete(`${SKILLS}/${id}/delete-skill/`),
  history: (id) => erpHttp.get(`${SKILLS}/${id}/get-skill-history/`),
  modelHistory: () => erpHttp.get(`${SKILLS}/get-skill-model-history/`),
  utils: makeScopedUtils(`${SKILLS}/utils/`),
}

export const assignmentApi = {
  list: (filters = {}) =>
    erpHttp.get(`${ASSIGN}/fetch-assignments/`, { params: normalizeParams(filters) }),
  get: (id) => erpHttp.get(`${ASSIGN}/${id}/get-assignment/`),
  create: (data) => erpHttp.post(`${ASSIGN}/create-assignment/`, data),
  update: (id, data) => erpHttp.patch(`${ASSIGN}/${id}/update-assignment/`, data),
  remove: (id) => erpHttp.delete(`${ASSIGN}/${id}/delete-assignment/`),
  confirm: (id) => erpHttp.post(`${ASSIGN}/${id}/confirm/`, {}),
  release: (id) => erpHttp.post(`${ASSIGN}/${id}/release/`, {}),
}

export const capacityApi = {
  utils: (companyIdOrProjectCode, scopeType) => {
    const isProject =
      companyIdOrProjectCode &&
      !UUID_REGEX.test(companyIdOrProjectCode) &&
      companyIdOrProjectCode !== 'all'
    const params = {}
    if (isProject) {
      params.project = companyIdOrProjectCode
    } else if (companyIdOrProjectCode) {
      params.company_id = companyIdOrProjectCode
    }
    if (scopeType) {
      params.scope_type = scopeType
    }
    return erpHttp.get(`${CAP}/utils/`, { params: normalizeParams(params) })
  },
  heatmap: (companyId, params = {}) =>
    erpHttp.get(`${CAP}/heatmap/`, {
      params: normalizeParams({ company_id: companyId, ...params }),
    }),
  utilisation: (resourceId, params = {}) =>
    erpHttp.get(`${CAP}/utilisation/`, {
      params: normalizeParams({ resource: resourceId, ...params }),
    }),
  bench: (companyId, params = {}) =>
    erpHttp.get(`${CAP}/bench/`, {
      params: normalizeParams({ company_id: companyId, ...params }),
    }),
  conflicts: (companyId, params = {}) =>
    erpHttp.get(`${CAP}/conflicts/`, {
      params: normalizeParams({ company_id: companyId, ...params }),
    }),
  resolveConflict: (id, data) => erpHttp.post(`${CAP}/${id}/resolve-conflict/`, data ?? {}),
}

export const recommendationApi = {
  list: (filters = {}) =>
    erpHttp.get(`${RECO}/fetch-recommendations/`, { params: normalizeParams(filters) }),
  generate: (companyId, data = {}) =>
    erpHttp.post(`${RECO}/generate/`, data, { params: toPlanningCompanyParams(companyId) }),
  accept: (id) => erpHttp.post(`${RECO}/${id}/accept/`, {}),
  dismiss: (id) => erpHttp.post(`${RECO}/${id}/dismiss/`, {}),
  utils: makeScopedUtils(`${RECO}/utils/`),
}
