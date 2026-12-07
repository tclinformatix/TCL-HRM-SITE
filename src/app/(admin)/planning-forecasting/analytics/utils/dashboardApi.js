import { erpHttp } from '@/core';

/**
 * Dashboard cockpit API (cache-first KPI bundles + RAG rollups). Verified against
 * dashboard_feature/views.py + utils.py. Base path /api/project-management/dashboard/cockpit/...
 */
const COCKPIT = '/api/project-management/dashboard/cockpit';

export const dashboardApi = {
  /** Portfolio cockpit. No `portfolio` → list of {portfolio_id,name,health}; with → envelope+grid. */
  portfolioHealth: (companyId, portfolioId, refresh) =>
    erpHttp.get(`${COCKPIT}/portfolio-health/`, {
      params: {
        company_id: companyId,
        portfolio: portfolioId,
        refresh: refresh ? 'true' : undefined,
      },
    }),
  programHealth: (programId, refresh) =>
    erpHttp.get(`${COCKPIT}/${programId}/program-health/`, {
      params: { refresh: refresh ? 'true' : undefined },
    }),
  projectHealth: (projectCode, refresh) =>
    erpHttp.get(`${COCKPIT}/${projectCode}/project-health/`, {
      params: { refresh: refresh ? 'true' : undefined },
    }),
  kpis: (scopeLevel, scopeRef, refresh) =>
    erpHttp.get(`${COCKPIT}/kpis/`, {
      params: {
        scope_level: scopeLevel,
        scope_ref: scopeRef,
        refresh: refresh ? 'true' : undefined,
      },
    }),

  /** Domain cockpits over the shared filter contract (scope_level + scope_ref). */
  financial: (scopeLevel, scopeRef) =>
    erpHttp.get(`${COCKPIT}/financial/`, {
      params: { scope_level: scopeLevel, scope_ref: scopeRef },
    }),
  riskQuality: (scopeLevel, scopeRef) =>
    erpHttp.get(`${COCKPIT}/risk-quality/`, {
      params: { scope_level: scopeLevel, scope_ref: scopeRef },
    }),
  resourceLoad: (scopeLevel, scopeRef) =>
    erpHttp.get(`${COCKPIT}/resource-load/`, {
      params: { scope_level: scopeLevel, scope_ref: scopeRef },
    }),
  forecast: (scopeLevel, scopeRef) =>
    erpHttp.get(`${COCKPIT}/forecast/`, {
      params: { scope_level: scopeLevel, scope_ref: scopeRef },
    }),
  /** Single-widget drill-down slice (1:1 with a bundle section). */
  widget: (widgetCode, scopeLevel, scopeRef) =>
    erpHttp.get(`${COCKPIT}/${widgetCode}/widget/`, {
      params: { scope_level: scopeLevel, scope_ref: scopeRef },
    }),

  refresh: (scopeLevel, scopeRef) =>
    erpHttp.post(
      `${COCKPIT}/refresh/`,
      {},
      { params: { scope_level: scopeLevel, scope_ref: scopeRef } }
    ),
};
