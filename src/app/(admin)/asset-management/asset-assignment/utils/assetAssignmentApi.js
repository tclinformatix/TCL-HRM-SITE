import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { isValidId } from '@/utils/query'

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

export const assetAssignmentApi = {
  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment/${id}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getUtils: async (companyId) => {
    const params = new URLSearchParams()
    if (isValidId(companyId)) {
      params.set('company_id', String(companyId))
    }

    const response = await fetch(`${API_BASE_URL}/api/asset-management/utils/asset-assignment/utils?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getList: async ({ companyId, pageSize, page = 1, search, filters = {} }) => {
    if (!isValidId(companyId)) {
      throw new Error('Company ID is required')
    }

    const params = new URLSearchParams({
      company_id: String(companyId),
      page_size: String(pageSize),
      page: String(page),
    })

    if (search) {
      params.set('search', String(search))
    }

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment/list?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  remove: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment/${id}/remove/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/asset-assignment/${id}/get-asset-assignment-history`
      : `${API_BASE_URL}/api/asset-management/asset-assignment/get-asset-assignment-model-history`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment/get-asset-assignment-model-history`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
