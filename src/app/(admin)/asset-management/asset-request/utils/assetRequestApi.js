import { ERP_BASE_URL } from '@/components/BaseURL'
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
    console.error(error)
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const assetRequestApi = {
  getUtils: async (companyId = null, categoryId = null) => {
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', companyId)
    if (categoryId) params.set('category_id', categoryId)

    const url = `${API_BASE_URL}/api/asset-management/utils/asset-request/utils${params.toString() ? `?${params.toString()}` : ''}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  get: async (companyId, pageSize, page = 1, filters = {}) => {
    if (!companyId) {
      throw new Error('Company ID is required')
    }

    const params = new URLSearchParams({
      company_id: String(companyId),
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/list?${params.toString()}`, {
      headers: getHeaders(),
    })

    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/asset-request/${id}/get-asset-request-history`
      : `${API_BASE_URL}/api/asset-management/asset-request/get-asset-request-model-history`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${id}/details`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  submit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${id}/submit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  resubmit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${id}/resubmit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  reverse: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${id}/reverse/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },
}
