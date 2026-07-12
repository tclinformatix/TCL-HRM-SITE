import { PM_BASE, getHeaders, handleApiError } from '../../_shared/planningApi'

/**
 * Resource Planning API (resources, teams, skills, assignments, capacity/heatmap, recommendations).
 * Verified against resource_feature / skill_feature / allocation_feature / optimisation_feature views.
 * Base path /api/project-management/resource-planning/...
 */

const RP = `${PM_BASE}/resource-planning`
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

const RES = `${RP}/resources`
const TEAMS = `${RP}/teams`
const SKILLS = `${RP}/skills`
const ASSIGN = `${RP}/assignments`
const CAP = `${RP}/capacity`
const RECO = `${RP}/recommendations`

export const resourceApi = {
  list: (companyId, filters = {}) => GET(`${RES}/fetch-resources/${qs({
 company_id: companyId,
...filters 
})}`),
  get: (id) => GET(`${RES}/${id}/get-resource/`),
  create: (data) => POST(`${RES}/create-resource/`, data),
  registerFromSource: (data) => POST(`${RES}/register-from-source/`, data),
  update: (id, data) => PATCH(`${RES}/${id}/update-resource/`, data),
  remove: (id) => DELETE(`${RES}/${id}/delete-resource/`),
  history: (id) => GET(`${RES}/${id}/get-resource-history/`),
  modelHistory: () => GET(`${RES}/get-resource-model-history/`),
  utils: (companyId) => GET(`${RES}/utils/${qs({ company_id: companyId })}`),
  // skills
  skills: (id) => GET(`${RES}/${id}/skills/`),
  addSkill: (id, data) => POST(`${RES}/${id}/add-skill/`, data),
  removeSkill: (id, rsId) => DELETE(`${RES}/${id}/remove-skill/${rsId}/`),
  updateSkill: (id, rsId, data) => PATCH(`${RES}/${id}/update-skill/${rsId}/`, data),
  skillMatrix: (companyId) => GET(`${RES}/skill-matrix/${qs({ company_id: companyId })}`),
  skillHistory: (id) => GET(`${RES}/${id}/get-skill-history/`),
  skillModelHistory: () => GET(`${RES}/get-skill-model-history/`),
  skillUtils: (companyId) => GET(`${RES}/resource-skills/utils/${qs({ company_id: companyId })}`),
  // rates
  rates: (id) => GET(`${RES}/${id}/rates/`),
  addRate: (id, data) => POST(`${RES}/${id}/add-rate/`, data),
  updateRate: (id, rateId, data) => PATCH(`${RES}/${id}/update-rate/${rateId}/`, data),
  deleteRate: (id, rateId) => DELETE(`${RES}/${id}/delete-rate/${rateId}/`),
  rateHistory: (id) => GET(`${RES}/${id}/get-rate-history/`),
  rateModelHistory: () => GET(`${RES}/get-rate-model-history/`),
  rateUtils: (companyId) => GET(`${RES}/resource-rates/utils/${qs({ company_id: companyId })}`),
  // availability
  availability: (id, from, to) => GET(`${RES}/${id}/availability/${qs({
 from,
to 
})}`),
  refreshAvailability: (id) => POST(`${RES}/${id}/refresh-availability/`, {}),
  availabilityUtils: (companyId) => GET(`${RES}/resource-availability/utils/${qs({ company_id: companyId })}`),
  forecastAvailability: (companyId, params = {}) => GET(`${RES}/forecast-availability/${qs({
 company_id: companyId,
...params 
})}`),
  shifts: (id) => GET(`${RES}/${id}/shifts/`),
}

export const teamApi = {
  list: (companyId, filters = {}) => GET(`${TEAMS}/fetch-teams/${qs({
 company_id: companyId,
...filters 
})}`),
  get: (id) => GET(`${TEAMS}/${id}/get-team/`),
  create: (data) => POST(`${TEAMS}/create-team/`, data),
  update: (id, data) => PATCH(`${TEAMS}/${id}/update-team/`, data),
  remove: (id) => DELETE(`${TEAMS}/${id}/delete-team/`),
  addMember: (id, data) => POST(`${TEAMS}/${id}/add-member/`, data),
  removeMember: (id, memberId) => DELETE(`${TEAMS}/${id}/remove-member/${memberId}/`),
  utils: (companyId) => GET(`${TEAMS}/utils/${qs({ company_id: companyId })}`),
  history: (id) => GET(`${TEAMS}/${id}/get-team-history/`),
  modelHistory: () => GET(`${TEAMS}/get-team-model-history/`),
}

export const skillApi = {
  list: (companyId, filters = {}) => GET(`${SKILLS}/fetch-skills/${qs({
 company_id: companyId,
...filters 
})}`),
  get: (id) => GET(`${SKILLS}/${id}/get-skill/`),
  create: (data) => POST(`${SKILLS}/create-skill/`, data),
  update: (id, data) => PATCH(`${SKILLS}/${id}/update-skill/`, data),
  remove: (id) => DELETE(`${SKILLS}/${id}/delete-skill/`),
  history: (id) => GET(`${SKILLS}/${id}/get-skill-history/`),
  modelHistory: () => GET(`${SKILLS}/get-skill-model-history/`),
  utils: (companyId) => GET(`${SKILLS}/utils/${qs({ company_id: companyId })}`),
}

export const assignmentApi = {
  list: (filters = {}) => GET(`${ASSIGN}/fetch-assignments/${qs(filters)}`),
  get: (id) => GET(`${ASSIGN}/${id}/get-assignment/`),
  create: (data) => POST(`${ASSIGN}/create-assignment/`, data),
  update: (id, data) => PATCH(`${ASSIGN}/${id}/update-assignment/`, data),
  remove: (id) => DELETE(`${ASSIGN}/${id}/delete-assignment/`),
  confirm: (id) => POST(`${ASSIGN}/${id}/confirm/`, {}),
  release: (id) => POST(`${ASSIGN}/${id}/release/`, {}),
}

export const capacityApi = {
  utils: (companyIdOrProjectCode, scopeType) => {
    const isProject = companyIdOrProjectCode && !/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(companyIdOrProjectCode) && companyIdOrProjectCode !== 'all'
    const params = {}
    if (isProject) {
      params.project = companyIdOrProjectCode
    } else {
      params.company_id = companyIdOrProjectCode || undefined
    }
    if (scopeType) {
      params.scope_type = scopeType
    }
    return GET(`${CAP}/utils/${qs(params)}`)
  },
  heatmap: (companyId, params = {}) => GET(`${CAP}/heatmap/${qs({
 company_id: companyId,
...params 
})}`),
  utilisation: (resourceId, params = {}) => GET(`${CAP}/utilisation/${qs({
 resource: resourceId,
...params 
})}`),
  bench: (companyId, params = {}) => GET(`${CAP}/bench/${qs({
 company_id: companyId,
...params 
})}`),
  conflicts: (companyId, params = {}) => GET(`${CAP}/conflicts/${qs({
 company_id: companyId,
...params 
})}`),
  resolveConflict: (id, data) => POST(`${CAP}/${id}/resolve-conflict/`, data ?? {}),
}

export const recommendationApi = {
  list: (filters = {}) => GET(`${RECO}/fetch-recommendations/${qs(filters)}`),
  generate: (companyId, data = {}) => POST(`${RECO}/generate/${qs({ company_id: companyId })}`, data),
  accept: (id) => POST(`${RECO}/${id}/accept/`, {}),
  dismiss: (id) => POST(`${RECO}/${id}/dismiss/`, {}),
  utils: (companyId) => GET(`${RECO}/utils/${qs({ company_id: companyId })}`),
}
