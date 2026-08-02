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

export const taxBracketApi = {
  getUtils: async (staticVal = 'true') => {
    const params = new URLSearchParams()
    if (staticVal) {
      params.set('static', staticVal)
    }
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/utils/?${params.toString()}`, {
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

    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/fetch-all/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (pk, data) => {
    // The instructions specify: "patch update: /api/service_payroll/tax-brackets/{pk}/update/"
    // Typically, standard updates in this system use PUT, but PATCH is requested for partial updates.
    // Let's use method: 'PATCH' as specified by "patch update" in the user request.
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/${pk}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    // The instructions explicitly specify: "delete: /api/service_payroll/tax-brackets/{pk}/update/"
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/${pk}/update/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/${pk}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/service_payroll/tax-brackets/model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
