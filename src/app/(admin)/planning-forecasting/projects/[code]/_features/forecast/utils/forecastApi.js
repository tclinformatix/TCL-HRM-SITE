import { PM_BASE, getHeaders, handleApiError } from '../../../../../_shared/planningApi'

/**
 * Schedule Forecast API (CPM/critical-path, EVM, prediction/burn, reschedule, Monte-Carlo, delays).
 * Base path /api/project-management/forecast/...
 */

const FC = `${PM_BASE}/forecast`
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

const SCH = `${FC}/schedules`
const DELAYS = `${FC}/delay-events`
const SIMS = `${FC}/simulations`

export const forecastScheduleApi = {
  utils: (companyId) => {
    const p = new URLSearchParams()
    if (companyId) p.set('company_id', companyId)
    const s = p.toString()
    return GET(`${SCH}/utils/${s ? `?${s}` : ''}`)
  },
  recalculate: (id) => POST(`${SCH}/${id}/recalculate/`, {}),
  criticalPath: (id) => GET(`${SCH}/${id}/critical-path/`),
  analysis: (id, asOf) => GET(`${SCH}/${id}/analysis/${qs({ as_of: asOf })}`),
  floatAnalysis: (id) => GET(`${SCH}/${id}/float-analysis/`),
  evm: (id, { as_of, persist } = {}) => GET(`${SCH}/${id}/evm/${qs({ as_of, persist })}`),
  snapshots: (id) => GET(`${SCH}/${id}/snapshots/`),
  completionPrediction: (id, method) => GET(`${SCH}/${id}/completion-prediction/${qs({ method })}`),
  burn: (id, { type, period } = {}) => GET(`${SCH}/${id}/burn/${qs({ type, period })}`),
  milestonePredictions: (id) => GET(`${SCH}/${id}/milestone-predictions/`),
  autoReschedule: (id, { mode, apply } = {}) => POST(`${SCH}/${id}/auto-reschedule/${qs({ mode, apply })}`, {}),
  simulate: (id, data) => POST(`${SCH}/${id}/simulate/`, data),
  simulations: (id) => GET(`${SCH}/${id}/simulations/`),
  history: (id) => GET(`${SCH}/${id}/get-analysis-history/`),
  modelHistory: () => GET(`${SCH}/get-analysis-model-history/`),
}

export const delayEventApi = {
  utils: (companyId, scheduleId) => {
    const p = new URLSearchParams()
    if (companyId) p.set('company_id', companyId)
    if (scheduleId) p.set('schedule_id', scheduleId)
    const s = p.toString()
    return GET(`${DELAYS}/utils/${s ? `?${s}` : ''}`)
  },
  list: (scheduleId, filters = {}) => GET(`${DELAYS}/fetch-delay-events/${qs({ schedule: scheduleId, ...filters })}`),
  create: (data) => POST(`${DELAYS}/create-delay-event/`, data),
  update: (id, data) => PATCH(`${DELAYS}/${id}/update-delay-event/`, data),
  remove: (id) => DELETE(`${DELAYS}/${id}/delete-delay-event/`),
  history: (id) => GET(`${DELAYS}/${id}/get-delay-event-history/`),
  modelHistory: () => GET(`${DELAYS}/get-delay-event-model-history/`),
}

export const simulationApi = {
  get: (id) => GET(`${SIMS}/${id}/get-simulation/`),
}
