import { PLANNING_BASE, getHeaders, handleApiError } from '../../../../../_shared/planningApi'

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

const SCHEDULES = `${PLANNING_BASE}/schedules`
const WBS = `${PLANNING_BASE}/wbs`
const DEPS = `${PLANNING_BASE}/dependencies`
const MILESTONES = `${PLANNING_BASE}/milestones`

export const schedulesApi = {
  getUtils: (companyId, projectScheduleId) => {
    const p = new URLSearchParams()
    if (companyId) p.set('company_id', companyId)
    if (projectScheduleId) p.set('project_schedule_id', projectScheduleId)
    const s = p.toString()
    return GET(`${SCHEDULES}/utils/${s ? `?${s}` : ''}`)
  },
  list: (companyId, projectCode, filters = {}) => GET(`${SCHEDULES}/fetch-schedules/${qs({ company_id: companyId, project: projectCode, ...filters })}`),
  get: (id) => GET(`${SCHEDULES}/${id}/get-schedule/`),
  create: (data) => POST(`${SCHEDULES}/create-schedule/`, data),
  update: (id, data) => PATCH(`${SCHEDULES}/${id}/update-schedule/`, data),
  remove: (id) => DELETE(`${SCHEDULES}/${id}/delete-schedule/`),
  baseline: (id) => POST(`${SCHEDULES}/${id}/baseline/`, {}),
  createRevision: (id) => POST(`${SCHEDULES}/${id}/create-revision/`, {}),
  instantiateTemplate: (id, templateId) => POST(`${SCHEDULES}/${id}/instantiate-template/`, { template: templateId }),
  gantt: (id) => GET(`${SCHEDULES}/${id}/gantt/`),
  variance: (id, { as_of, persist } = {}) => GET(`${SCHEDULES}/${id}/get-variance/${qs({ as_of, persist })}`),
  history: (id) => GET(`${SCHEDULES}/${id}/get-schedule-history/`),
  modelHistory: () => GET(`${SCHEDULES}/get-schedule-model-history/`),
}

export const taskApi = {
  list: (scheduleId, tree = false) => GET(`${WBS}/fetch-tasks/${qs({ schedule: scheduleId, tree: tree ? 'true' : undefined })}`),
  create: (data) => POST(`${WBS}/create-task/`, data),
  update: (id, data) => PATCH(`${WBS}/${id}/update-task/`, data),
  remove: (id) => DELETE(`${WBS}/${id}/delete-task/`),
  reorder: (payload) => POST(`${WBS}/reorder/`, payload),
  logProgress: (id, data) => POST(`${WBS}/${id}/log-progress/`, data),
  history: (id) => GET(`${WBS}/${id}/get-task-history/`),
  modelHistory: () => GET(`${WBS}/get-task-model-history/`),
}

export const dependencyApi = {
  create: (data) => POST(`${DEPS}/create-dependency/`, data),
  remove: (id) => DELETE(`${DEPS}/${id}/delete-dependency/`),
  history: (id) => GET(`${DEPS}/${id}/get-task-dependency-history/`),
  modelHistory: () => GET(`${DEPS}/get-task-dependency-model-history/`),
}

export const milestoneApi = {
  create: (data) => POST(`${MILESTONES}/create-milestone/`, data),
  update: (id, data) => PATCH(`${MILESTONES}/${id}/update-milestone/`, data),
  remove: (id) => DELETE(`${MILESTONES}/${id}/delete-milestone/`),
  signOff: (id) => POST(`${MILESTONES}/${id}/sign-off/`, {}),
  history: (id) => GET(`${MILESTONES}/${id}/get-milestone-history/`),
  modelHistory: () => GET(`${MILESTONES}/get-milestone-model-history/`),
}
