import { erpHttp } from '@/core'
import { PLANNING_PATH } from '../../_shared/planningApi'

const PROJECTS = `${PLANNING_PATH}/projects`

export const planningProfileApi = {
  /** Returns the profile or throws (404) when none exists yet — caller treats 404 as "no profile". */
  getProfile: (projectCode) => erpHttp.get(`${PROJECTS}/${projectCode}/get-planning-profile/`),
  /** Upsert — first save creates, later saves update. Body: program, category, business_unit, priority, planned_start, planned_end, health, ... */
  setProfile: (projectCode, data) => erpHttp.post(`${PROJECTS}/${projectCode}/set-planning-profile/`, data),
  /** Body: strategic_goal, contribution_weight, notes */
  alignGoal: (projectCode, data) => erpHttp.post(`${PROJECTS}/${projectCode}/align-goal/`, data),
  unalignGoal: (projectCode, goalId) => erpHttp.post(`${PROJECTS}/${projectCode}/unalign-goal/${goalId}/`, {}),
  getAlignedGoals: (projectCode) => erpHttp.get(`${PROJECTS}/${projectCode}/get-aligned-goals/`),
  getPlanningHistory: (planningPk) => erpHttp.get(`${PROJECTS}/${planningPk}/get-planning-history/`),
  getPlanningModelHistory: () => erpHttp.get(`${PROJECTS}/get-planning-model-history/`),
  getGoalHistory: (pk) => erpHttp.get(`${PROJECTS}/${pk}/get-goal-history/`),
  getGoalModelHistory: () => erpHttp.get(`${PROJECTS}/get-goal-model-history/`),
}

export default planningProfileApi
