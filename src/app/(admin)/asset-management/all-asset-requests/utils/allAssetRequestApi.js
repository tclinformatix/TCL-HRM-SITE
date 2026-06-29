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

export const allAssetRequestApi = {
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

    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/list?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${pk}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${pk}/get-asset-request-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/get-asset-request-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  assign: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${pk}/assign/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  getUtils: async (companyId, categoryId, subCategoryId) => {
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', companyId)
    if (categoryId) params.set('category_id', categoryId)
    if (subCategoryId) params.set('sub_category_id', subCategoryId)
    const query = params.toString()

    const response = await fetch(`${API_BASE_URL}/api/asset-management/utils/asset-request/utils${query ? `?${query}` : ''}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-request/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
  remove: async (assignmentId) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment/${assignmentId}/remove/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
