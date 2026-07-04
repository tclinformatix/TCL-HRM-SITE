import { PLANNING_BASE, getHeaders, handleApiError } from '../../_shared/planningApi'

/**
 * Planning profile + strategic alignment API (nested under planning/projects/{project_code}).
 * `pk` is the project_code (CharField), per the backend PlanningProfileViewSet.
 * Note: unalign-goal is a POST with goal_id in the path (not DELETE).
 */

const PROJECTS = `${PLANNING_BASE}/projects`
const GET = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError)
const POST = (url, body) => fetch(url, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body ?? {}) }).then(handleApiError)

export const planningProfileApi = {
  /** Returns the profile or throws (404) when none exists yet — caller treats 404 as "no profile". */
  getProfile: (projectCode) => GET(`${PROJECTS}/${projectCode}/get-planning-profile/`),
  /** Upsert — first save creates, later saves update. Body: program, category, business_unit, priority, planned_start, planned_end, health, … */
  setProfile: (projectCode, data) => POST(`${PROJECTS}/${projectCode}/set-planning-profile/`, data),
  /** Body: strategic_goal, contribution_weight, notes */
  alignGoal: (projectCode, data) => POST(`${PROJECTS}/${projectCode}/align-goal/`, data),
  unalignGoal: (projectCode, goalId) => POST(`${PROJECTS}/${projectCode}/unalign-goal/${goalId}/`, {}),
  getAlignedGoals: (projectCode) => GET(`${PROJECTS}/${projectCode}/get-aligned-goals/`),
  getPlanningHistory: (planningPk) => GET(`${PROJECTS}/${planningPk}/get-planning-history/`),
  getPlanningModelHistory: () => GET(`${PROJECTS}/get-planning-model-history/`),
  getGoalHistory: (pk) => GET(`${PROJECTS}/${pk}/get-goal-history/`),
  getGoalModelHistory: () => GET(`${PROJECTS}/get-goal-model-history/`),
}

export const projectsApi = {
  getUtils: (companyId) => {
    const p = new URLSearchParams()
    if (companyId) p.set('company_id', companyId)
    return GET(`${PROJECTS}/utils/?${p.toString()}`)
  },
  list: (companyId, { page, page_size, search } = {}) => {
    const p = new URLSearchParams()
    if (companyId) p.set('company_id', companyId)
    if (page) p.set('page', page)
    if (page_size) p.set('page_size', page_size)
    if (search) p.set('search', search)
    return GET(`${PROJECTS}/fetch-projects/?${p.toString()}`)
  },
}

