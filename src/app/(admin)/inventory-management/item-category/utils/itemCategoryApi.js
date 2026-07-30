import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { createBulkApi } from '@/components/bulk/bulkUploadApi'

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
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const itemCategoryApi = {
  getUtils: async (companyId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    const query = params.toString()
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/utils/${query ? `?${query}` : ''}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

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

    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/fetch-categories/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/create-category/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/${pk}/delete-category/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/${pk}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/${pk}/update-category/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/${pk}/get-item-category-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/get-item-category-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getSubCategories: async (companyId, categoryId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/fetch-sub-categories/?company_id=${companyId}&category_id=${categoryId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getItems: async (companyId, categoryId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-category/fetch-items/?company_id=${companyId}&category_id=${categoryId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}

/** Bulk upload client — see `inventory_management/urls.py` for the prefix ordering. */
export const itemCategoryBulkApi = createBulkApi('/api/inventory-management/item-category/bulk')
