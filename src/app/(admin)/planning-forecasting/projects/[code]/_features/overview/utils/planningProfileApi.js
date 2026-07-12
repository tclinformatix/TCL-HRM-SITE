import { PLANNING_BASE, getHeaders, handleApiError } from '../../../../../_shared/planningApi'

const PROJECTS = `${PLANNING_BASE}/projects`
const GET = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError)
const POST = (url, body) => fetch(url, {
 method: 'POST',
headers: getHeaders(),
body: JSON.stringify(body ?? {}) 
}).then(handleApiError)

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
