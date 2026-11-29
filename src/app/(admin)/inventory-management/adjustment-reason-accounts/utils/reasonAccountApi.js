import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { utilsQuery, utilsQueryString } from '@/utils/utilsFetcher'

const API_BASE_URL = ERP_BASE_URL
const BASE = `${API_BASE_URL}/api/inventory-management/adjustment/reason-account`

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
    const err = new Error(message)
    err.status = response.status
    throw err
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const reasonAccountApi = {
  getUtils: async (params = {}) => {
    const response = await fetch(`${BASE}/utils/${utilsQueryString(utilsQuery(params))}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  // Returns one row per reason code — including unmapped ones, so the fallback is visible.
  list: async (companyId) => {
    const response = await fetch(`${BASE}/fetch/?company_id=${companyId}`, {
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

  remove: async (id) => {
    const response = await fetch(`${BASE}/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
