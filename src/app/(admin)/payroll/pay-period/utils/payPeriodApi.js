import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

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

export const payPeriodApi = {
  getUtils: async (staticVal = 'true') => {
    const params = new URLSearchParams()
    if (staticVal) {
      params.set('static', staticVal)
    }
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/utils/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  list: async (companyId, pageSize = 20, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: String(companyId),
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      if (key === 'company_id') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/fetch/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${pk}/update/`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${pk}/fetch-pay-period/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Everything the pay-period detail page shows, in one call.
   *
   * Its figures come from the same modules the payroll and recovery reports are built on,
   * so the dashboard and the report cannot disagree about the same period.
   */
  getDashboard: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${pk}/dashboard/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  generatePeriods: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/generate-periods/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  bulkStatusUpdate: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/bulk-status-update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },
}
