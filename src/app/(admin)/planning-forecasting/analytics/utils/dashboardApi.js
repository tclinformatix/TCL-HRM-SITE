import { PM_BASE, getHeaders, handleApiError } from '../../_shared/planningApi'

/**
 * Dashboard cockpit API (cache-first KPI bundles + RAG rollups). Verified against
 * dashboard_feature/views.py + utils.py. Base path /api/project-management/dashboard/cockpit/...
 *
 * Reads are freshness-tagged: scope reads return `{data, computed_at, is_stale}`;
 * portfolio-health (no portfolio) returns `{company_id, portfolios:[{portfolio_id,name,health}]}`,
 * and (with a portfolio) `{...envelope, grid:{programs, projects}}`.
 * Domain cockpits return `{scope_level, scope_ref, health, health_breakdown, kpis, computed_at, is_stale}`.
 */

const COCKPIT = `${PM_BASE}/dashboard/cockpit`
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

export const dashboardApi = {
  /** Portfolio cockpit. No `portfolio` → list of {portfolio_id,name,health}; with → envelope+grid. */
  portfolioHealth: (companyId, portfolioId, refresh) =>
    GET(`${COCKPIT}/portfolio-health/${qs({
 company_id: companyId,
portfolio: portfolioId,
refresh: refresh ? 'true' : '' 
})}`),
  programHealth: (programId, refresh) => GET(`${COCKPIT}/${programId}/program-health/${qs({ refresh: refresh ? 'true' : '' })}`),
  projectHealth: (projectCode, refresh) => GET(`${COCKPIT}/${projectCode}/project-health/${qs({ refresh: refresh ? 'true' : '' })}`),
  kpis: (scopeLevel, scopeRef, refresh) => GET(`${COCKPIT}/kpis/${qs({
 scope_level: scopeLevel,
scope_ref: scopeRef,
refresh: refresh ? 'true' : '' 
})}`),

  /** Domain cockpits over the shared filter contract (scope_level + scope_ref). */
  financial: (scopeLevel, scopeRef) => GET(`${COCKPIT}/financial/${qs({
 scope_level: scopeLevel,
scope_ref: scopeRef 
})}`),
  riskQuality: (scopeLevel, scopeRef) => GET(`${COCKPIT}/risk-quality/${qs({
 scope_level: scopeLevel,
scope_ref: scopeRef 
})}`),
  resourceLoad: (scopeLevel, scopeRef) => GET(`${COCKPIT}/resource-load/${qs({
 scope_level: scopeLevel,
scope_ref: scopeRef 
})}`),
  forecast: (scopeLevel, scopeRef) => GET(`${COCKPIT}/forecast/${qs({
 scope_level: scopeLevel,
scope_ref: scopeRef 
})}`),
  /** Single-widget drill-down slice (1:1 with a bundle section). */
  widget: (widgetCode, scopeLevel, scopeRef) => GET(`${COCKPIT}/${widgetCode}/widget/${qs({
 scope_level: scopeLevel,
scope_ref: scopeRef 
})}`),

  refresh: (scopeLevel, scopeRef) => POST(`${COCKPIT}/refresh/${qs({
 scope_level: scopeLevel,
scope_ref: scopeRef 
})}`, {}),
}
