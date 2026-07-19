import { PM_BASE, getHeaders, handleApiError, toPagination } from '../../_shared/planningApi'

/**
 * AI Forecast API (predictions + early-warning insights + executive summary).
 * Verified against ai_feature/views.py + prediction_utils.py + insight_utils.py.
 * Base paths /api/project-management/ai/predictions/... and /ai/insights/...
 *
 * Advisory only — these endpoints read/predict/warn; they never mutate plan data.
 * `predict` is async (202 → poll `predictions` for the fresh active row).
 * Lists are the FLAT planning paginator → normalise with toPagination().
 */

const PRED = `${PM_BASE}/ai/predictions`
const INS = `${PM_BASE}/ai/insights`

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

/** Forecast targets (verified VALID_TARGETS). label = human-facing card title. */
export const AI_TARGETS = [
  {
 value: 'completion_date',
label: 'Completion Date',
icon: 'solar:calendar-mark-broken' 
},
  {
 value: 'overrun_prob',
label: 'Cost-Overrun Probability',
icon: 'solar:wallet-money-broken' 
},
  {
 value: 'resource_shortage',
label: 'Resource Shortage',
icon: 'solar:users-group-rounded-broken' 
},
  {
 value: 'procurement_delay',
label: 'Procurement Delay',
icon: 'solar:box-broken' 
},
  {
 value: 'cashflow',
label: 'Cashflow',
icon: 'solar:banknote-2-broken' 
},
  {
 value: 'risk_score',
label: 'Risk Score',
icon: 'solar:danger-triangle-broken' 
},
  {
 value: 'burn_rate',
label: 'Burn Rate',
icon: 'solar:fire-broken' 
},
  {
 value: 'defect_rate',
label: 'Defect Rate',
icon: 'solar:bug-broken' 
},
  {
 value: 'productivity',
label: 'Productivity',
icon: 'solar:chart-2-broken' 
},
]

export const predictionApi = {
  /** Trend list (paginated): { target, scope, scope_level, status, as_of }. */
  list: (filters = {}) => GET(`${PRED}/predictions/${qs(filters)}`),
  get: (id) => GET(`${PRED}/${id}/get-prediction/`),
  /** Queue an async run: { target, scope_ref, scope_level?, company_id?, as_of? } → 202. */
  predict: (data) => POST(`${PRED}/predict/`, data),
  accuracy: (filters = {}) => GET(`${PRED}/accuracy/${qs(filters)}`),
}

export const insightApi = {
  /** Inbox list (paginated): { scope, scope_level, type, category, severity, status }. */
  list: (filters = {}) => GET(`${INS}/insights/${qs(filters)}`),
  getUtils: (companyId) => {
    const params = { static: 'true' }
    if (companyId) params.company_id = companyId
    return GET(`${INS}/utils/${qs(params)}`)
  },
  get: (id) => GET(`${INS}/${id}/get-insight/`),
  acknowledge: (id) => POST(`${INS}/${id}/acknowledge/`, {}),
  action: (id) => POST(`${INS}/${id}/action/`, {}),
  dismiss: (id) => POST(`${INS}/${id}/dismiss/`, {}),
  /** Composed summary for a scope: { scope_level, scope } → {summary, predictions, open_insights}. */
  executiveSummary: (scopeLevel, scopeRef) =>
    GET(`${INS}/executive-summary/${qs({
 scope_level: scopeLevel,
scope: scopeRef 
})}`),
}

export { toPagination }

/**
 * Map an Insight (list or detail) → the InsightPanel item contract
 * ({ id, severity, title, message }). Used to drop real early-warnings on the
 * Workspace Overview + relevant tabs (the full-circle UX).
 */
export const toPanelInsight = (ins) => ({
  id: ins.id,
  severity: ins.severity,
  title: ins.title,
  message: ins.narrative || ins.category_display || ins.category || ins.insight_type_display || ins.insight_type,
})

/** Render a prediction's JSON predicted_value into a short display string. */
export const formatPredictedValue = (pv) => {
  if (pv == null) return '—'
  if (typeof pv !== 'object') return String(pv)
  if (pv.date) return pv.date
  if (pv.value != null) return typeof pv.value === 'number' ? pv.value.toFixed(2) : String(pv.value)
  if (pv.probability != null) return `${(Number(pv.probability) * 100).toFixed(0)}%`
  const keys = Object.keys(pv)
  return keys.length ? `${keys[0]}: ${pv[keys[0]]}` : '—'
}
