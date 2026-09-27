import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { cachedRequest, invalidatePermissionCache, peekCache } from './permissionCache'

const API_BASE_URL = `${BaseURL}/api/service_permission`

/**
 * Build request headers for authenticated JSON API calls.
 */
const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

/**
 * Normalize API responses and throw on non-2xx.
 *
 * The thrown error carries `status` and the parsed body as `data`, so callers
 * can act on structured refusals (an undo conflict, a confirmation phrase).
 */
const handleApiError = async (response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    const error = new Error(body.error || body.detail || 'API request failed')
    error.status = response.status
    error.data = body
    throw error
  }
  return response.json()
}

const qs = (params = {}) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, item))
    } else {
      search.append(key, value)
    }
  })
  const str = search.toString()
  return str ? `?${str}` : ''
}

const fetchJson = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError)

/** Cached GET. Pass `{ cache: false }` for feeds that must always be live. */
const get = (path, params, { cache = true } = {}) => {
  const url = `${API_BASE_URL}${path}${qs(params)}`
  return cache ? cachedRequest(url, () => fetchJson(url)) : fetchJson(url)
}

/** The last cached response for a GET, for painting before the refresh lands. */
const peek = (path, params) => peekCache(`${API_BASE_URL}${path}${qs(params)}`)

const send = async (method, path, body) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: getHeaders(),
    ...(body === undefined ? {} : { body: JSON.stringify(body ?? {}) }),
  })
  const data = await handleApiError(response)
  // A dry run changes nothing, so it must not throw away warm data.
  if (!body?.dry_run) invalidatePermissionCache()
  return data
}

const post = (path, body) => send('POST', path, body ?? {})
const put = (path, body) => send('PUT', path, body ?? {})
const del = (path) => send('DELETE', path)

// ==================== ROLES ====================

export const roleApi = {
  getAll: () => get('/role/fetch-all/'),
  peekAll: () => peek('/role/fetch-all/'),
  create: (payload) => post('/role/create/', payload),
  update: (id, payload) => put(`/role/${id}/update/`, payload),
  delete: (id) => del(`/role/${id}/delete/`),
  getPermissions: (id) => get(`/role/${id}/permissions/`),

  /**
   * Change history. Pass an id for one role's trail, omit it for model-level
   * history — the same signature every other module's `getHistory` uses, so it
   * drops straight into useRecordActions.
   */
  getHistory: (id = null) =>
    id
      ? get(`/role/${id}/get-history/`, undefined, { cache: false })
      : get('/role/get-model-history/', undefined, { cache: false }),

  // Data scope (companies / locations)
  getScope: (roleId) => get(`/role-extended-permission/by-role/${roleId}/`),
  assignScope: (payload) => post('/role-extended-permission/assign/', payload),
  removeScope: (payload) => post('/role-extended-permission/remove/', payload),
}

// ==================== MATRIX ====================

export const matrixApi = {
  /**
   * The whole feature x action grid for a role or a user, with per-cell state
   * and provenance. Replaces the old five-call fan-out that the browser had to
   * join by hand.
   *
   * @param {'role'|'user'} scope
   * @param {string|number} id
   * @param {Object} [options] - { company_id, search, feature, compact }
   */
  get: (scope, id, options = {}) => get('/permission/matrix/', { scope, id, ...options }),

  /**
   * Apply a staged diff to a role. Keyed by (feature, action) names — never
   * permission IDs.
   *
   * @param {Object} payload - { role_id, company_ids, grants: [{feature, action}], revokes: [...] }
   */
  setRoleMatrix: (payload) => post('/role-permission/set-matrix/', payload),

  /**
   * Apply a staged diff to a user's direct overrides.
   *
   * @param {Object} payload - { user_id, grants, revokes, denies, undenies, reason, company_ids }
   */
  setUserMatrix: (payload) => post('/user-permission/set-matrix/', payload),
}

// ==================== USERS / EMPLOYEES ====================

export const userPermissionApi = {
  /** What this person can actually do, and where each grant came from. */
  getEffective: (userId, companyId) =>
    get(`/permission-check/effective/${userId}/`, { company_id: companyId }),

  getHistory: (userId = null) =>
    userId
      ? get(`/user-permission/${userId}/get-history/`, undefined, { cache: false })
      : get('/user-permission/get-model-history/', undefined, { cache: false }),

  /** Many users x one permission set in a single call. */
  bulkAssign: (payload) => post('/user-permission/bulk-assign/', payload),

  // Data scope
  getScope: (userId) => get(`/user-extended-permission/by-user/${userId}/`),
  assignScope: (payload) => post('/user-extended-permission/assign/', payload),
  removeScope: (payload) => post('/user-extended-permission/remove/', payload),
}

export const userRoleApi = {
  getByUser: (userId) => get(`/user-role/by-user/${userId}/`),
  getAll: () => get('/user-role/fetch-all/'),
  addRoles: (payload) => post('/user-role/add-roles/', payload),
  removeRoles: (payload) => post('/user-role/remove-roles/', payload),
  bulkAssign: (payload) => post('/user-role/bulk-assign/', payload),
  activate: (id) => post(`/user-role/${id}/activate/`),
  deactivate: (id) => post(`/user-role/${id}/deactivate/`),
  getHistory: (userId = null) =>
    userId
      ? get(`/user-role/${userId}/get-history/`, undefined, { cache: false })
      : get('/user-role/get-model-history/', undefined, { cache: false }),
}

// ==================== BULK ACCESS ====================

/**
 * Grant-all / revoke-all. Every call accepts `dry_run: true` for an impact
 * preview; targeting everyone needs `confirm_text` equal to the phrase the
 * preview returns.
 */
export const bulkPermissionApi = {
  /** @param {Object} payload - { user_ids, all_employees, options: { lift_denies }, reason, dry_run, confirm_text } */
  grantAllUsers: (payload) => post('/user-permission/grant-all/', payload),
  /** @param {Object} payload - { user_ids, all_employees, options: { include_roles, include_defaults }, reason, dry_run, confirm_text } */
  revokeAllUsers: (payload) => post('/user-permission/revoke-all/', payload),
  /** @param {Object} payload - { role_ids, all_roles, options: { include_system_roles }, reason, dry_run, confirm_text } */
  grantAllRoles: (payload) => post('/role-permission/grant-all/', payload),
  revokeAllRoles: (payload) => post('/role-permission/revoke-all/', payload),

  /** Restore points, newest first. @param {Object} params - { target_type: 'USER'|'ROLE', page, page_size } */
  getOperations: (params = {}) => get('/bulk-operation/fetch-all/', params, { cache: false }),
  undo: (id, payload = {}) => post(`/bulk-operation/${id}/undo/`, payload),
}

// ==================== DEFAULT PERMISSIONS ====================

export const defaultPermissionApi = {
  /** Role, permission count and coverage (who lacks the defaults). */
  getSummary: () => get('/default-permission/summary/'),
  peekSummary: () => peek('/default-permission/summary/'),
  getMatrix: (options = {}) => get('/default-permission/matrix/', options),
  setMatrix: (payload) => post('/default-permission/set-matrix/', payload),
  /** @param {Object} payload - { missing_only | all_employees | user_ids, reason, dry_run } */
  apply: (payload) => post('/default-permission/apply/', payload),
  getOperations: (params = {}) => get('/default-permission/operations/', params, { cache: false }),
  undo: (id, payload = {}) => post(`/default-permission/${id}/undo/`, payload),
}

// ==================== AUDIT ====================

export const accessAuditApi = {
  /**
   * Module-wide feed of who changed access recently.
   *
   * @param {Object} params - { actor, action, search, start_date, end_date, page, page_size }
   */
  getLog: (params = {}) => get('/permission-check/access-log/', params, { cache: false }),
}

// ==================== LOOKUPS ====================

export const permissionLookupApi = {
  getFeatures: () => get('/feature/fetch-all/'),
  getActions: () => get('/action/fetch-all/'),
  getFeatureHistory: (id = null) =>
    id
      ? get(`/feature/${id}/get-history/`, undefined, { cache: false })
      : get('/feature/get-model-history/', undefined, { cache: false }),
}

// ==================== EMPLOYEES / COMPANY (shared HRM endpoints) ====================

const hrmGet = (path, params) => {
  const url = `${BaseURL}${path}${qs(params)}`
  return cachedRequest(url, () => fetchJson(url))
}

export const directoryApi = {
  /**
   * Everyone these pages list — name, placement, roles, direct grant counts and
   * the filter options — in one light call. Prefer this over `getEmployees`,
   * whose serializer is built for employee editing and takes seconds.
   */
  getPermissionDirectory: () => get('/permission/directory/'),
  peekPermissionDirectory: () => peek('/permission/directory/'),
  getPermissionDirectoryEntry: (employeeId) =>
    get(`/permission/directory/${encodeURIComponent(employeeId)}/`),

  getEmployees: (params = {}) => hrmGet('/api/employee/employees/fetch-all/', params),
  getCompanies: (params = {}) => hrmGet('/api/business_company/company/fetch-all/', params),
  getLocations: (params = {}) => hrmGet('/api/business_company/company-location/fetch-all/', params),
  getDepartments: (params = {}) => hrmGet('/api/business_company/company-department/fetch-all/', params),
}

export default {
  roleApi,
  matrixApi,
  userPermissionApi,
  userRoleApi,
  bulkPermissionApi,
  defaultPermissionApi,
  accessAuditApi,
  permissionLookupApi,
  directoryApi,
}
