import { PM_BASE, getHeaders, handleApiError } from '../../../../../_shared/planningApi'

/**
 * Stakeholder API (register + interest matrix, meetings + action items, decisions, escalations).
 * Verified against stakeholder_feature/views.py. Base path /api/project-management/stakeholders/...
 * Decisions are signatory-gated (submit). Filters accept project_code.
 */

const SH = `${PM_BASE}/stakeholders`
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

const REG = `${SH}/register`
const MEET = `${SH}/meetings`
const AITEMS = `${SH}/meeting-action-items`
const DEC = `${SH}/decisions`
const ESC = `${SH}/escalations`

export const stakeholderApi = {
  list: (companyId, projectCode, filters = {}) => GET(`${REG}/fetch-stakeholders/${qs({ company_id: companyId, project: projectCode, ...filters })}`),
  create: (data) => POST(`${REG}/create-stakeholder/`, data),
  update: (id, data) => PATCH(`${REG}/${id}/update-stakeholder/`, data),
  remove: (id) => DELETE(`${REG}/${id}/delete-stakeholder/`),
  interestMatrix: (companyId, projectCode) => GET(`${REG}/interest-matrix/${qs({ company_id: companyId, project: projectCode })}`),
  utils: (projectCode) => GET(`${REG}/utils/${qs({ project: projectCode })}`),
  fetchMetrics: (projectCode) => GET(`${REG}/fetch-stakeholders-metrics/${qs({ project: projectCode })}`),
  getHistory: (id) => GET(`${REG}/${id}/get-stakeholder-history/`),
  getModelHistory: (projectCode) => GET(`${REG}/get-stakeholder-model-history/${qs({ project: projectCode })}`),
}

export const meetingApi = {
  list: (projectCode, filters = {}) => GET(`${MEET}/fetch-meetings/${qs({ project: projectCode, ...filters })}`),
  utils: (projectCode) => GET(`${MEET}/utils/${qs({ project: projectCode })}`),
  get: (id) => GET(`${MEET}/${id}/get-meeting/`),
  create: (data) => POST(`${MEET}/create-meeting/`, data),
  update: (id, data) => PATCH(`${MEET}/${id}/update-meeting/`, data),
  remove: (id) => DELETE(`${MEET}/${id}/delete-meeting/`),
  getHistory: (id) => GET(`${MEET}/${id}/get-meeting-history/`),
  getModelHistory: (projectCode) => GET(`${MEET}/get-meeting-model-history/${qs({ project: projectCode })}`),
}

export const actionItemApi = {
  list: (meetingId) => GET(`${AITEMS}/fetch-action-items/${qs({ meeting: meetingId })}`),
  get: (id) => GET(`${AITEMS}/${id}/get-action-item/`),
  utils: (projectCode) => GET(`${AITEMS}/utils/${qs({ project: projectCode })}`),
  create: (data) => POST(`${AITEMS}/create-action-item/`, data),
  update: (id, data) => PATCH(`${AITEMS}/${id}/update-action-item/`, data),
  remove: (id) => DELETE(`${AITEMS}/${id}/delete-action-item/`),
  getHistory: (id) => GET(`${AITEMS}/${id}/get-action-item-history/`),
  getModelHistory: (projectCode) => GET(`${AITEMS}/get-action-item-model-history/${qs({ project: projectCode })}`),
}

export const decisionApi = {
  list: (projectCode, filters = {}) => GET(`${DEC}/fetch-decisions/${qs({ project: projectCode, ...filters })}`),
  get: (id) => GET(`${DEC}/${id}/get-decision/`),
  utils: (projectCode) => GET(`${DEC}/utils/${qs({ project: projectCode })}`),
  create: (data) => POST(`${DEC}/create-decision/`, data),
  update: (id, data) => PATCH(`${DEC}/${id}/update-decision/`, data),
  remove: (id) => DELETE(`${DEC}/${id}/delete-decision/`),
  submit: (id) => POST(`${DEC}/${id}/submit/`, {}),
  supersede: (id, data) => POST(`${DEC}/${id}/supersede/`, data ?? {}),
  getHistory: (id) => GET(`${DEC}/${id}/get-decision-history/`),
  getModelHistory: (projectCode) => GET(`${DEC}/get-decision-model-history/${qs({ project: projectCode })}`),
}

export const escalationApi = {
  list: (projectCode, filters = {}) => GET(`${ESC}/fetch-escalations/${qs({ project: projectCode, ...filters })}`),
  get: (id) => GET(`${ESC}/${id}/get-escalation/`),
  utils: (projectCode, meetingId) => GET(`${ESC}/utils/${qs({ project: projectCode, ...(meetingId ? { meeting_id: meetingId } : {}) })}`),
  create: (data) => POST(`${ESC}/create-escalation/`, data),
  update: (id, data) => PATCH(`${ESC}/${id}/update-escalation/`, data),
  remove: (id) => DELETE(`${ESC}/${id}/delete-escalation/`),
  acknowledge: (id) => POST(`${ESC}/${id}/acknowledge/`, {}),
  resolve: (id, data) => POST(`${ESC}/${id}/resolve/`, data ?? {}),
  getHistory: (id) => GET(`${ESC}/${id}/get-escalation-history/`),
  getModelHistory: (projectCode) => GET(`${ESC}/get-escalation-model-history/${qs({ project: projectCode })}`),
}
