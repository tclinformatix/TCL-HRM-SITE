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

export const assetRequestApi = {
  // Personal Requests
  list: async (companyId, pageSize = 20, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/list/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  listAll: async (companyId, pageSize = 20, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/list-all/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  submit: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/submit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  requestModification: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/request-modification/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  resubmit: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/resubmit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  assign: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/assign/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/${pk}/get-asset-request-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/my-asset-request/get-asset-request-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
  getUtils: async (companyId, categoryId) => {
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', companyId)
    if (categoryId) params.set('category_id', categoryId)
    const query = params.toString()

    const response = await fetch(`${API_BASE_URL}/api/asset-management/utils/my-asset-request/utils/${query ? `?${query}` : ''}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
