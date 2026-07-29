import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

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
 */
const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    throw new Error(error.error || error.detail || 'API request failed')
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

const get = async (path, params) => {
  const response = await fetch(`${API_BASE_URL}${path}${qs(params)}`, { headers: getHeaders() })
  return handleApiError(response)
}

const post = async (path, body) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body ?? {}),
  })
  return handleApiError(response)
}

const put = async (path, body) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(body ?? {}),
  })
  return handleApiError(response)
}

const del = async (path) => {
  const response = await fetch(`${API_BASE_URL}${path}`, { method: 'DELETE', headers: getHeaders() })
  return handleApiError(response)
}

// ==================== ROLES ====================

export const roleApi = {
  getAll: () => get('/role/fetch-all/'),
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
    id ? get(`/role/${id}/get-history/`) : get('/role/get-model-history/'),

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
   * @param {Object} [options] - { company_id, search, feature }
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
      ? get(`/user-permission/${userId}/get-history/`)
      : get('/user-permission/get-model-history/'),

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
      ? get(`/user-role/${userId}/get-history/`)
      : get('/user-role/get-model-history/'),
}

// ==================== AUDIT ====================

export const accessAuditApi = {
  /**
   * Module-wide feed of who changed access recently.
   *
   * @param {Object} params - { actor, action, search, start_date, end_date, page, page_size }
   */
  getLog: (params = {}) => get('/permission-check/access-log/', params),
}

// ==================== LOOKUPS ====================

export const permissionLookupApi = {
  getFeatures: () => get('/feature/fetch-all/'),
  getActions: () => get('/action/fetch-all/'),
  getFeatureHistory: (id = null) =>
    id ? get(`/feature/${id}/get-history/`) : get('/feature/get-model-history/'),
}

// ==================== EMPLOYEES / COMPANY (shared HRM endpoints) ====================

const hrmGet = async (path, params) => {
  const response = await fetch(`${BaseURL}${path}${qs(params)}`, { headers: getHeaders() })
  return handleApiError(response)
}

export const directoryApi = {
  getEmployees: (params = {}) => hrmGet('/api/employee/employees/fetch-all/', params),
  getCompanies: () => hrmGet('/api/business_company/company/fetch-all/'),
  getLocations: () => hrmGet('/api/business_company/company-location/fetch-all/'),
  getDepartments: () => hrmGet('/api/business_company/company-department/fetch-all/'),
}

export default {
  roleApi,
  matrixApi,
  userPermissionApi,
  userRoleApi,
  accessAuditApi,
  permissionLookupApi,
  directoryApi,
}
