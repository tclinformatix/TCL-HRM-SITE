import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = ERP_BASE_URL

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
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const assetMaintenancePlanApi = {
  getUtils: async (companyId = null) => {
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', companyId)
    const query = params.toString()

    const response = await fetch(`${API_BASE_URL}/api/asset-management/utils/asset-maintainance-plan/utils/${query ? `?${query}` : ''}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  get: async (companyId, pageSize, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    if (companyId) {
      params.set('company_id', companyId)
    }

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-maintainance-plan/list/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-maintainance-plan/${id}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/asset-maintainance-plan/${id}/get-maintenance-plan-history`
      : `${API_BASE_URL}/api/asset-management/asset-maintainance-plan/get-maintenance-plan-model-history/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-maintainance-plan/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-maintainance-plan/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-maintainance-plan/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
