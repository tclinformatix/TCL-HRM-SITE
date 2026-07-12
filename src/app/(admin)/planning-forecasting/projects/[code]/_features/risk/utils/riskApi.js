import { PM_BASE, getHeaders, handleApiError } from '../../../../../_shared/planningApi'

/**
 * Risk API (register + responses + analytics + issues + assumptions/constraints + lessons).
 * Verified against risk_feature/views.py + risk_serializer.py. Base path /api/project-management/risk/...
 * Risks/issues filter by project (accepts project_code). probability_level/impact_level are 1-N ints.
 */

const RK = `${PM_BASE}/risk`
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

const REG = `${RK}/register`
const RESP = `${RK}/responses`
const ANALYTICS = `${RK}/analytics`
const ISSUES = `${RK}/issues`
const LESSONS = `${RK}/lessons`

export const riskApi = {
  list: (projectCode, filters = {}) => GET(`${REG}/fetch-risks/${qs({
 project: projectCode,
...filters 
})}`),
  get: (id) => GET(`${REG}/${id}/get-risk/`),
  utils: (projectCode, scheduleId) => {
    const p = new URLSearchParams()
    if (projectCode) p.set('project', projectCode)
    if (scheduleId) p.set('project_schedule_id', scheduleId)
    const s = p.toString()
    return GET(`${REG}/utils/${s ? `?${s}` : ''}`)
  },
  create: (data) => POST(`${REG}/create-risk/`, data),
  update: (id, data) => PATCH(`${REG}/${id}/update-risk/`, data),
  remove: (id) => DELETE(`${REG}/${id}/delete-risk/`),
  assess: (id) => POST(`${REG}/${id}/assess/`, {}),
  // submitAcceptance: (id) => POST(`${REG}/${id}/submit-acceptance/`, {}),
  submit: (id) => POST(`${REG}/${id}/submit-acceptance/`, {}),
  escalate: (id, data) => POST(`${REG}/${id}/escalate/`, data ?? {}),
  close: (id, data) => POST(`${REG}/${id}/close/`, data ?? {}),
  getHistory: (id, params = {}) => GET(`${REG}/${id}/get-risk-history/${qs(params)}`),
  getModelHistory: (params = {}) => GET(`${REG}/get-risk-model-history/${qs(params)}`),
}

export const riskResponseApi = {
  list: (riskId) => GET(`${RESP}/fetch-responses/${qs({ risk: riskId })}`),
  get: (id) => GET(`${RESP}/${id}/get-response/`),
  create: (data) => POST(`${RESP}/create-response/`, data),
  update: (id, data) => PATCH(`${RESP}/${id}/update-response/`, data),
  remove: (id) => DELETE(`${RESP}/${id}/delete-response/`),
  submit: (id) => POST(`${RESP}/${id}/submit/`, {}),
  utils: (projectCode) => GET(`${RESP}/utils/${qs({ project_code: projectCode })}`),
  getHistory: (id, params = {}) => GET(`${RESP}/${id}/get-response-history/${qs(params)}`),
  getModelHistory: (params = {}) => GET(`${RESP}/get-response-model-history/${qs(params)}`),
}

export const riskAnalyticsApi = {
  exposure: (projectCode, params = {}) => GET(`${ANALYTICS}/exposure/${qs({
 project: projectCode,
...params 
})}`),
  heatmap: (projectCode, params = {}) => GET(`${ANALYTICS}/heatmap/${qs({
 project: projectCode,
...params 
})}`),
}

export const issueApi = {
  list: (projectCode, filters = {}) => GET(`${ISSUES}/fetch-issues/${qs({
 project: projectCode,
...filters 
})}`),
  create: (data) => POST(`${ISSUES}/create-issue/`, data),
  update: (id, data) => PATCH(`${ISSUES}/${id}/update-issue/`, data),
  remove: (id) => DELETE(`${ISSUES}/${id}/delete-issue/`),
  getHistory: (id, params = {}) => GET(`${ISSUES}/${id}/get-issue-history/${qs(params)}`),
  getModelHistory: (params = {}) => GET(`${ISSUES}/get-issue-model-history/${qs(params)}`),
  utils: (projectCode) => GET(`${ISSUES}/utils/${qs({ project: projectCode })}`),
}

// Assumptions / Constraints / Dependencies share the generic scoped-log ViewSet (fetch-items/...).
const scopedLog = (path) => ({
  list: (projectCode, filters = {}) => GET(`${RK}/${path}/fetch-items/${qs({
 project: projectCode,
...filters 
})}`),
  create: (data) => POST(`${RK}/${path}/create-item/`, data),
  update: (id, data) => PATCH(`${RK}/${path}/${id}/update-item/`, data),
  remove: (id) => DELETE(`${RK}/${path}/${id}/delete-item/`),
  utils: () => GET(`${RK}/${path}/utils/`),
  getHistory: (id, params = {}) => GET(`${RK}/${path}/${id}/get-item-history/${qs(params)}`),
  getModelHistory: (params = {}) => GET(`${RK}/${path}/get-item-model-history/${qs(params)}`),
})
export const assumptionApi = scopedLog('assumptions')
export const constraintApi = scopedLog('constraints')

export const lessonApi = {
  list: (projectCode, filters = {}) => GET(`${LESSONS}/fetch-lessons/${qs({
 project: projectCode,
...filters 
})}`),
  create: (data) => POST(`${LESSONS}/create-lesson/`, data),
  update: (id, data) => PATCH(`${LESSONS}/${id}/update-lesson/`, data),
  remove: (id) => DELETE(`${LESSONS}/${id}/delete-lesson/`),
  get: (id) => GET(`${LESSONS}/${id}/get-lesson/`),
  getHistory: (id, params = {}) => GET(`${LESSONS}/${id}/get-lesson-history/${qs(params)}`),
  getModelHistory: (params = {}) => GET(`${LESSONS}/get-lesson-model-history/${qs(params)}`),
  utils: (projectCode) => GET(`${LESSONS}/utils/${qs({ project_code: projectCode })}`),
}
