import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = BaseURL

/**
 * Attendance pay rules — what a day of each attendance status is worth.
 *
 * Nested under `payroll-settings/` on the backend and gated on the same
 * `payroll-settings` permission feature, because it is the same page and the same
 * audience. That is why this lives beside `payrollSettingsApi` rather than in a
 * module of its own.
 *
 * `list` is deliberately unpaginated: a company has one rule per status per scope,
 * and a narrower rule is only readable next to the broader one it overrides.
 * `useFetchList` already handles a bare array response.
 */

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    const message = error.error || error.detail || error.message || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

const BASE = `${API_BASE_URL}/api/service_payroll/payroll-settings/attendance-rules`

const buildParams = (params = {}) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    search.set(key, String(value))
  })
  return search
}

export const attendancePayRuleApi = {
  getUtils: async (params = { static: 'true' }) => {
    const response = await fetch(`${BASE}/utils/?${buildParams(params).toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  // Signature matches what `useFetchList` calls with. Page and page size are accepted
  // and ignored: the endpoint returns the company's whole rule set in one response.
  list: async (companyId, pageSize = 20, page = 1, filters = {}) => {
    // `search` is forwarded like every other filter — the endpoint searches over
    // status, scope and rule type. It used to be dropped here, which left the table's
    // search box inert: `TableView` renders the rows it is handed and does no
    // filtering of its own.
    const params = buildParams({ company_id: companyId })
    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      if (key === 'company_id') return
      params.set(key, String(value))
    })

    const response = await fetch(`${BASE}/?${params.toString()}`, { headers: getHeaders() })
    return handleApiError(response)
  },

  /**
   * Dry run: the deductions this employee's rules would produce for a pay period,
   * with the explanation and formula behind each one. Writes nothing.
   */
  preview: async (employeeId, payPeriodId) => {
    const params = buildParams({ employee_id: employeeId, pay_period_id: payPeriodId })
    const response = await fetch(`${BASE}/preview/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${BASE}/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${BASE}/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${BASE}/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id) => {
    const response = await fetch(`${BASE}/${id}/history/`, { headers: getHeaders() })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${BASE}/model-history/`, { headers: getHeaders() })
    return handleApiError(response)
  },
}

export default attendancePayRuleApi
