import { ERP_BASE_URL } from '@/components/BaseURL'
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

export const assetMaintainerApi = {
  getUtils: async (companyId = null, categoryId = null) => {
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', String(companyId))
    if (categoryId) params.set('category_id', String(categoryId))

    const response = await fetch(
      `${API_BASE_URL}/api/asset-management/utils/asset-sub-category-maintainer/utils${params.toString() ? `?${params.toString()}` : ''}`,
      { headers: getHeaders() },
    )
    return handleApiError(response)
  },

  getList: async ({ companyId, categoryId, subCategoryId, pageSize = 20, page = 1, search } = {}) => {
    if (!isValidId(companyId)) {
      throw new Error('Company ID is required')
    }

    const params = new URLSearchParams({
      company_id: String(companyId),
      page_size: String(pageSize),
      page: String(page),
    })

    if (categoryId) params.set('category_id', String(categoryId))
    if (subCategoryId) params.set('sub_category_id', String(subCategoryId))
    if (search) params.set('search', String(search))

    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment-responsible/list/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment-responsible/${id}/details`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment-responsible/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment-responsible/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment-responsible/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/asset-assignment-responsible/${id}/get-responsible-history/`
      : `${API_BASE_URL}/api/asset-management/asset-assignment-responsible/get-responsible-model-history/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-assignment-responsible/get-responsible-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
