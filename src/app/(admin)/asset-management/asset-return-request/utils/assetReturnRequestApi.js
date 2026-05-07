import { ERP_BASE_URL } from '@/components/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = ERP_BASE_URL + '/api'

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({
      error: 'Unknown error occurred',
    }))
    const message = error.error || error.detail || 'Api request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return null
  }

  return response.json()
}

export const assetReturnRequestApi = {
  getList: async (companyId, page = 1, pageSize = 10, filters = {}) => {
    let url = `${API_BASE_URL}/asset-management/asset-return-request/list/?company_id=${companyId}&page=${page}&page_size=${pageSize}`
    Object.keys(filters).forEach((key) => {
      if (filters[key]) {
        url += `&${key}=${filters[key]}`
      }
    })

    const response = await fetch(url, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/asset-management/asset-return-request/${id}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getUtils: async (companyId = null, categoryId = null) => {
    let url = `${API_BASE_URL}/asset-management/utils/asset-return-request/utils/`
    const params = new URLSearchParams()
    if (companyId) params.append('company_id', companyId)
    if (categoryId) params.append('category_id', categoryId)
    if (params.toString()) url += `?${params.toString()}`

    const response = await fetch(url, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/asset-management/asset-return-request/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/asset-management/asset-return-request/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/asset-management/asset-return-request/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id) => {
    const response = await fetch(`${API_BASE_URL}/asset-management/asset-return-request/${id}/get-asset-return-request-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/asset-management/asset-return-request/get-asset-return-request-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
