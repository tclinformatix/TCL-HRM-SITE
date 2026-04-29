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
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

const isValidId = (value) => value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null'

export const assetSubCategorySignatoryApi = {
  getUtils: async (companyId, categoryId) => {
    if (!isValidId(companyId) || !isValidId(categoryId)) {
      throw new Error('Company and category are required')
    }

    const params = new URLSearchParams({
      company_id: String(companyId),
      category_id: String(categoryId),
    })

    const response = await fetch(`${API_BASE_URL}/api/asset-management/utils/asset-sub-category-approval-level/utils?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getList: async ({ companyId, categoryId, subCategoryId, pageSize, page = 1, search }) => {
    if (!isValidId(companyId) || !isValidId(categoryId) || !isValidId(subCategoryId)) {
      throw new Error('Company, category, and sub-category are required')
    }

    const params = new URLSearchParams({
      company_id: String(companyId),
      category_id: String(categoryId),
      sub_category_id: String(subCategoryId),
      page_size: String(pageSize),
      page: String(page),
    })

    if (search) {
      params.set('search', String(search))
    }

    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/list/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/${id}/details`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/${id}/get-approval-level-history`
      : `${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/get-approval-level-model-history`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/asset-management/asset-sub-category-approval-level/get-approval-level-model-history`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
