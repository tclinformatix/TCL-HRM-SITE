import { PM_BASE, getHeaders, handleApiError } from '../../../../../_shared/planningApi'

/**
 * Budget Planning API (budgets, versions, lines, categories, cashflow, rolling-forecast).
 * Verified against budget_feature/views.py + budget_serializer.py. Base path
 * /api/project-management/budget-planning/... Budgets list by company_id + project (project_code).
 * create-budget auto-creates a v1 draft version. Versions are signatory-gated (submit → freeze).
 */

const BP = `${PM_BASE}/budget-planning`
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
const PATCH = (url, body) => fetch(url, {
 method: 'PATCH',
headers: getHeaders(),
body: JSON.stringify(body ?? {}) 
}).then(handleApiError)
const DELETE = (url) => fetch(url, {
 method: 'DELETE',
headers: getHeaders() 
}).then(handleApiError)

const BUDGETS = `${BP}/budgets`
const VERSIONS = `${BP}/versions`
const LINES = `${BP}/lines`
const CATS = `${BP}/categories`
const CASHFLOW = `${BP}/cashflow`
const FORECAST = `${BP}/rolling-forecast`

export const budgetApi = {
  list: (projectCode, filters = {}) => GET(`${BUDGETS}/fetch-budgets/${qs({
 project: projectCode,
...filters 
})}`),
  get: (id) => GET(`${BUDGETS}/${id}/get-budget/`),
  fetchByProject: (projectCode) => GET(`${BUDGETS}/fetch-budget-by-project/${qs({ project_id: projectCode })}`),
  utils: (projectCode) => GET(`${BUDGETS}/utils/${qs({ project: projectCode })}`),
  create: (data) => POST(`${BUDGETS}/create-budget/`, data),
  update: (id, data) => PATCH(`${BUDGETS}/${id}/update-budget/`, data),
  remove: (id) => DELETE(`${BUDGETS}/${id}/delete-budget/`),
  history: (id) => GET(`${BUDGETS}/${id}/get-budget-history/`),
  modelHistory: () => GET(`${BUDGETS}/get-budget-model-history/`),
}

export const versionApi = {
  list: (budgetId) => GET(`${VERSIONS}/fetch-versions/${qs({ budget: budgetId })}`),
  get: (id) => GET(`${VERSIONS}/${id}/get-version/`),
  utils: (projectCode) => GET(`${VERSIONS}/utils/${qs({ project: projectCode })}`),
  create: (data) => POST(`${VERSIONS}/create-version/`, data),
  update: (id, data) => PATCH(`${VERSIONS}/${id}/update-version/`, data),
  remove: (id) => DELETE(`${VERSIONS}/${id}/delete-version/`),
  submit: (id) => POST(`${VERSIONS}/${id}/submit/`, {}),
  freeze: (id) => POST(`${VERSIONS}/${id}/freeze/`, {}),
  createRevision: (id) => POST(`${VERSIONS}/${id}/create-revision/`, {}),
  rollup: (id) => GET(`${VERSIONS}/${id}/rollup/`),
  loadFromBoq: (id, data) => POST(`${VERSIONS}/${id}/load-from-boq/`, data),
  loadResourceCosts: (id, data) => POST(`${VERSIONS}/${id}/load-resource-costs/`, data),
  syncActuals: (id, data) => POST(`${VERSIONS}/${id}/sync-actuals/`, data),
  variance: (id, asOf) => GET(`${VERSIONS}/${id}/variance/${qs({ as_of: asOf })}`),
  history: (id) => GET(`${VERSIONS}/${id}/get-version-history/`),
  modelHistory: () => GET(`${VERSIONS}/get-version-model-history/`),
}

export const lineApi = {
  list: (versionId, params = {}) => GET(`${LINES}/fetch-lines/${qs({
 version: versionId,
...params 
})}`),
  utils: (project, project_schedule_id, boq_budgeting_header_id) => {
    if (typeof project === 'object' && project !== null) {
      return GET(`${LINES}/utils/${qs(project)}`)
    }
    return GET(`${LINES}/utils/${qs({
 project,
project_schedule_id,
boq_budgeting_header_id 
})}`)
  },
  create: (data) => POST(`${LINES}/create-line/`, data),
  update: (id, data) => PATCH(`${LINES}/${id}/update-line/`, data),
  remove: (id) => DELETE(`${LINES}/${id}/delete-line/`),
}

export const budgetCategoryApi = {
  list: (projectCode, filters = {}) => GET(`${CATS}/fetch-categories/${qs({
 project: projectCode,
...filters 
})}`),
  create: (data) => POST(`${CATS}/create-category/`, data),
  update: (id, data) => PATCH(`${CATS}/${id}/update-category/`, data),
  remove: (id) => DELETE(`${CATS}/${id}/delete-category/`),
  seedDefaults: () => POST(`${CATS}/seed-defaults/`, {}),
  utils: (projectCode) => GET(`${CATS}/utils/${qs({ project: projectCode })}`),
  history: (id) => GET(`${CATS}/${id}/get-budget-category-history/`),
  modelHistory: () => GET(`${CATS}/get-budget-category-model-history/`),
}

export const cashflowApi = {
  fetch: (budgetId) => GET(`${CASHFLOW}/fetch-cashflow/${qs({ budget: budgetId })}`),
  generate: (data) => POST(`${CASHFLOW}/generate/`, data),
  history: (id) => GET(`${CASHFLOW}/${id}/get-cash-flow-plan-history/`),
  modelHistory: () => GET(`${CASHFLOW}/get-cash-flow-plan-model-history/`),
  bucketHistory: (id) => GET(`${CASHFLOW}/${id}/get-cash-flow-bucket-history`),
  bucketModelHistory: () => GET(`${CASHFLOW}/get-cash-flow-bucket-model-history/`),
}

export const forecastApi = {
  fetch: (budgetId) => GET(`${FORECAST}/fetch-forecasts/${qs({ budget: budgetId })}`),
  recompute: (data) => POST(`${FORECAST}/recompute/`, data),
  history: (id) => GET(`${FORECAST}/${id}/get-rolling-forecast-history/`),
  modelHistory: () => GET(`${FORECAST}/get-rolling-forecast-model-history/`),
}
