import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { createBulkApi } from '@/components/bulk/bulkUploadApi'

const API_BASE_URL = BaseURL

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
    const message = error.error || error.detail || 'API request failed'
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

export const manualAttendanceApi = {
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        queryParams.set(key, String(val))
      }
    })

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/utils/?${queryParams.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },


  list: async (params = {}) => {
    const { companyId, date, page, pageSize, ...rest } = params
    if (!companyId || !date) return { paginated_data: { results: [] } }

    const queryParams = new URLSearchParams({
      company_id: String(companyId),
      date: String(date),
    })

    if (page) {
      queryParams.set('page', String(page))
    }
    if (pageSize) {
      queryParams.set('page_size', String(pageSize))
    }

    Object.entries(rest || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      queryParams.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/list-employees/?${queryParams.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  bulkUpdate: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/bulk-update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  // Several days of ONE employee, each with its own values, saved all-or-nothing.
  // On a 400 the thrown error carries `rowErrors` ([{ date, error }]) so the
  // editor can point at the failing days.
  employeeBulkSave: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/employee-bulk-save/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
      const rowErrors = Array.isArray(body.errors) ? body.errors : []
      const err = new Error(
        body.error || body.detail ||
        (rowErrors.length ? `${rowErrors.length} day(s) could not be saved` : 'Failed to save attendance')
      )
      err.status = response.status
      err.rowErrors = rowErrors
      throw err
    }
    return body
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_attendance/manual-attendance/model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  }
}

/** Bulk upload through the shared bulk engine (Excel / CSV / JSON). */
export const manualAttendanceBulkApi = createBulkApi('/api/service_attendance/manual-attendance/bulk', BaseURL)
