import { PM_BASE, getHeaders, handleApiError, toPagination } from '../../_shared/planningApi'

/**
 * Reporting API (declarative 77-report catalogue + run + snapshot poll/export).
 * Verified against report_feature/views.py + utils.py + runner.py.
 * Base path /api/project-management/reports/...
 *
 * `run` returns a ReportSnapshot detail: status `done` (200, result_json ready) OR
 * `queued` (202, heavy/async) → poll `getSnapshot(id)` until done/failed (same pattern
 * as Monte-Carlo). result_json shape is provider-specific: typically `{rows:[...], ...summary}`.
 * `catalogue` returns `{count, results}` (NOT paginated); snapshots list IS paginated.
 */

const REPORTS = `${PM_BASE}/reports`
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

export const reportApi = {
  /** Permission-filtered catalogue: { category, company_id, search }. */
  catalogue: (filters = {}) => GET(`${REPORTS}/catalogue/${qs(filters)}`),
  schema: (code) => GET(`${REPORTS}/${code}/schema/`),
  /** Run a report: { code, params } → snapshot (200 done | 202 queued). */
  run: (data) => POST(`${REPORTS}/run/`, data),
  snapshots: (filters = {}) => GET(`${REPORTS}/snapshots/${qs(filters)}`),
  getSnapshot: (id) => GET(`${REPORTS}/${id}/get-snapshot/`),
  /** Export URL for a done snapshot (opened directly; auth header not attachable on <a>). */
  exportUrl: (id, fmt) => `${REPORTS}/${id}/export/${qs({ export_format: fmt })}`,
}

export { toPagination }

/** Report categories (verified against the provider registry @register categories). */
export const REPORT_CATEGORIES = [
  {
 value: '',
label: 'All Categories' 
},
  {
 value: 'executive',
label: 'Executive' 
},
  {
 value: 'planning',
label: 'Planning' 
},
  {
 value: 'progress',
label: 'Progress' 
},
  {
 value: 'financial',
label: 'Financial' 
},
  {
 value: 'resource',
label: 'Resource' 
},
  {
 value: 'risk',
label: 'Risk' 
},
  {
 value: 'quality',
label: 'Quality' 
},
  {
 value: 'forecast',
label: 'Forecast' 
},
  {
 value: 'kpi',
label: 'KPI' 
},
]
