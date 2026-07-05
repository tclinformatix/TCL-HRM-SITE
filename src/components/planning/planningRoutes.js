/**
 * Planning & Forecasting deep-link route contract (frontend doc `01 §5`).
 *
 * `resolveEntityRoute({ type, id, projectCode })` maps any record reference to an in-app route.
 * `EntityLink` and `EntityPeekDrawer` are thin switches over this table — extend it as later
 * tiers land. Returns `null` when the reference cannot be routed (e.g. a project-scoped type with
 * no projectCode), so callers can render a non-clickable label instead.
 */

const BASE = '/planning-forecasting'

// Types that live inside the Project Workspace (need a projectCode + tab).
const WORKSPACE_TAB = {
  schedule: 'schedule',
  task: 'schedule',
  milestone: 'schedule',
  dependency: 'schedule',
  scope_baseline: 'scope',
  cr: 'scope',
  scope_change_request: 'scope',
  deliverable: 'scope',
  scope_item: 'scope',
  budget_version: 'budget',
  budget_line: 'budget',
  resources_assignment: 'resources',
  forecast_snapshot: 'forecast',
  analysis: 'forecast',
  simulation: 'forecast',
  delay_event: 'forecast',
  risk: 'risk',
  issue: 'risk',
  stakeholder: 'stakeholders',
  meeting: 'stakeholders',
  decision: 'stakeholders',
  defect: 'quality',
  ncr: 'quality',
  inspection: 'quality',
}

// Types that live on the global Construction & WIP page (sub-tab + focus).
const CONSTRUCTION_TAB = {
  contract: 'contracts',
  ipc: 'billing',
  ra_bill: 'billing',
  vo: 'vo',
  wip: 'wip',
}

export const resolveEntityRoute = ({ type, id, projectCode } = {}) => {
  if (!type) return null
  const t = String(type).toLowerCase()

  if (t === 'project') return id ? `${BASE}/projects/${id}` : null
  if (t === 'portfolio' || t === 'program') return `${BASE}/structure?focus=${id}`
  if (t === 'resource' || t === 'team') return id ? `${BASE}/resources/${id}` : null
  if (t === 'report' || t === 'dashboard') return `${BASE}/analytics?tab=reports&focus=${id}`
  if (t === 'calendar') return id ? `${BASE}/calendars/${id}` : null

  if (t === 'cr' || t === 'scope_change_request') {
    if (!projectCode) return null
    return `${BASE}/projects/${projectCode}/change-request/${id}`
  }

  if (t === 'budget_version') {
    if (!projectCode) return null
    return id ? `${BASE}/projects/${projectCode}/budget-versions/${id}` : `${BASE}/projects/${projectCode}?tab=budget`
  }

  if (CONSTRUCTION_TAB[t]) return `${BASE}/construction?tab=${CONSTRUCTION_TAB[t]}&focus=${id}`

  if (WORKSPACE_TAB[t]) {
    if (!projectCode) return null
    const tab = WORKSPACE_TAB[t]
    // The schedule container itself has no focus id.
    return t === 'schedule'
      ? `${BASE}/projects/${projectCode}?tab=${tab}`
      : `${BASE}/projects/${projectCode}?tab=${tab}&focus=${id}`
  }

  return null
}

export default resolveEntityRoute
