/**
 * Planning & Forecasting deep-link route contract (frontend doc `01 §5`).
 *
 * `resolveEntityRoute({ type, id, projectCode, riskId })` maps any record reference
 * to an in-app route. Returns `null` when the reference cannot be routed (e.g. a
 * project-scoped type with no projectCode), so callers can render a non-clickable label.
 */

const BASE = '/planning-forecasting';

const hasId = (id) => id !== undefined && id !== null && String(id).trim() !== '';

// Project-scoped entities that have dedicated nested `[id]` detail pages.
const PROJECT_DETAIL_ROUTE = {
  scope_baseline: { segment: 'baselines', tab: 'scope', subTab: 'baselines' },
  baseline: { segment: 'baselines', tab: 'scope', subTab: 'baselines' },
  cr: { segment: 'change-request', tab: 'scope', subTab: 'crs' },
  scope_change_request: { segment: 'change-request', tab: 'scope', subTab: 'crs' },
  budget_version: { segment: 'budget-versions', tab: 'budget' },
  risk: { segment: 'risks', tab: 'risk', subTab: 'register' },
  lesson: { segment: 'lessons', tab: 'risk', subTab: 'lessons' },
  lesson_learned: { segment: 'lessons', tab: 'risk', subTab: 'lessons' },
  decision: { segment: 'decisions', tab: 'stakeholders', subTab: 'decisions' },
  escalation: { segment: 'escalations', tab: 'stakeholders', subTab: 'escalations' },
  meeting: { segment: 'meetings', tab: 'stakeholders', subTab: 'meetings' },
  ncr: { segment: 'ncrs', tab: 'quality', subTab: 'ncrs' },
};

// Types that live inside the Project Workspace tabs (no dedicated `[id]` page).
const WORKSPACE_TAB = {
  schedule: { tab: 'schedule', noFocus: true },
  task: { tab: 'schedule', subTab: 'wbs' },
  milestone: { tab: 'schedule', subTab: 'milestones' },
  dependency: { tab: 'schedule', subTab: 'deps' },
  deliverable: { tab: 'scope', subTab: 'baselines' },
  scope_item: { tab: 'scope', subTab: 'baselines' },
  budget_line: { tab: 'budget', subTab: 'lines' },
  resources_assignment: { tab: 'resources' },
  forecast_snapshot: { tab: 'forecast', subTab: 'evm' },
  analysis: { tab: 'forecast', subTab: 'evm' },
  simulation: { tab: 'forecast', subTab: 'montecarlo' },
  delay_event: { tab: 'forecast', subTab: 'delays' },
  issue: { tab: 'risk', subTab: 'issues' },
  assumption: { tab: 'risk', subTab: 'logs' },
  constraint: { tab: 'risk', subTab: 'logs' },
  stakeholder: { tab: 'stakeholders', subTab: 'register' },
  defect: { tab: 'quality', subTab: 'defects' },
  inspection: { tab: 'quality', subTab: 'kpis' },
  ai_insight: { tab: 'ai' },
};

// Types that live on the global Construction & WIP hub (or its dedicated `[id]` routes).
const CONSTRUCTION_ROUTE = {
  contract: { segment: 'contracts', tab: 'contracts' },
  vo: { segment: 'vo', tab: 'vo' },
  variation_order: { segment: 'vo', tab: 'vo' },
  ipc: { segment: 'ipc', tab: 'billing', subTab: 'ipc' },
  ra_bill: { segment: 'ra', tab: 'billing', subTab: 'ra' },
  ra: { segment: 'ra', tab: 'billing', subTab: 'ra' },
  revrec: { segment: 'revrec', tab: 'billing', subTab: 'revrec' },
  revenue_recognition: { segment: 'revrec', tab: 'billing', subTab: 'revrec' },
  package: { segment: 'packages', tab: 'subcontracts', subTab: 'packages' },
  subcontract_package: { segment: 'packages', tab: 'subcontracts', subTab: 'packages' },
  dpr: { segment: 'daily-progress', tab: 'site', subTab: 'dpr' },
  daily_progress: { segment: 'daily-progress', tab: 'site', subTab: 'dpr' },
  wip_relief: { segment: 'wip-relief', tab: 'wip', subTab: 'relief' },
  wip: { tab: 'wip', subTab: 'ledger' },
};

const buildQuery = (entries) => {
  const qs = new URLSearchParams();
  Object.entries(entries).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
};

export const resolveEntityRoute = ({ type, id, projectCode, riskId } = {}) => {
  if (!type) return null;
  const t = String(type).toLowerCase();
  const idPresent = hasId(id);
  const encodedId = idPresent ? encodeURIComponent(String(id)) : '';
  const encodedProject = projectCode ? encodeURIComponent(String(projectCode)) : '';

  if (t === 'project') return idPresent ? `${BASE}/projects/${encodedId}` : null;
  if (t === 'portfolio' || t === 'program') {
    return `${BASE}/structure${buildQuery({ focus: idPresent ? id : '' })}`;
  }
  if (t === 'resource' || t === 'team') {
    return idPresent ? `${BASE}/resources/${encodedId}` : `${BASE}/resources`;
  }
  if (t === 'report' || t === 'dashboard') {
    return `${BASE}/analytics${buildQuery({ tab: 'reports', focus: idPresent ? id : '' })}`;
  }
  if (t === 'calendar') {
    return idPresent ? `${BASE}/calendars/${encodedId}` : `${BASE}/calendars`;
  }

  // Nested Risk Response route: /projects/[code]/risks/[id]/responses/[responseId]
  if (t === 'risk_response' || t === 'response') {
    if (!encodedProject) return null;
    if (idPresent && hasId(riskId)) {
      return `${BASE}/projects/${encodedProject}/risks/${encodeURIComponent(String(riskId))}/responses/${encodedId}`;
    }
    if (hasId(riskId)) {
      return `${BASE}/projects/${encodedProject}/risks/${encodeURIComponent(String(riskId))}`;
    }
    return `${BASE}/projects/${encodedProject}?tab=risk&sub_tab=register`;
  }

  // Dedicated nested project detail routes
  const detailCfg = PROJECT_DETAIL_ROUTE[t];
  if (detailCfg) {
    if (!encodedProject) return null;
    if (idPresent) {
      return `${BASE}/projects/${encodedProject}/${detailCfg.segment}/${encodedId}`;
    }
    return `${BASE}/projects/${encodedProject}${buildQuery({
      tab: detailCfg.tab,
      sub_tab: detailCfg.subTab,
    })}`;
  }

  // Construction & WIP global hub / detail routes
  const constructionCfg = CONSTRUCTION_ROUTE[t];
  if (constructionCfg) {
    if (idPresent && constructionCfg.segment) {
      return `${BASE}/construction/${constructionCfg.segment}/${encodedId}`;
    }
    return `${BASE}/construction${buildQuery({
      tab: constructionCfg.tab,
      sub_tab: constructionCfg.subTab,
      focus: idPresent ? id : '',
    })}`;
  }

  // In-workspace tab routes
  const wsCfg = WORKSPACE_TAB[t];
  if (wsCfg) {
    if (!encodedProject) return null;
    return `${BASE}/projects/${encodedProject}${buildQuery({
      tab: wsCfg.tab,
      sub_tab: wsCfg.subTab,
      focus: !wsCfg.noFocus && idPresent ? id : '',
    })}`;
  }

  return null;
};

export default resolveEntityRoute;
