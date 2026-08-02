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

export const itemApi = {
  getUtils: async (companyId = '', categoryId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    if (categoryId) {
      params.set('category_id', categoryId)
    }
    const query = params.toString()
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/utils/${query ? `?${query}` : ''}`, {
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

    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/fetch-items/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/create-item/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/delete-item/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/fetch-item-detail/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/update-item/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/get-item-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/get-item-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  // Bulk operations
  bulkActivate: async (itemIds) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/bulk-activate/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ item_ids: itemIds }),
    })
    return handleApiError(response)
  },

  bulkDeactivate: async (itemIds) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/bulk-deactivate/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ item_ids: itemIds }),
    })
    return handleApiError(response)
  },

  // Clone item
  clone: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/clone-item/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  // Supplier relations
  listSuppliers: async (itemId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/suppliers/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  addSupplier: async (itemId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/add-supplier/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  updateSupplier: async (itemId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/update-supplier/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  removeSupplier: async (itemId, linkId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/remove-supplier/`, {
      method: 'DELETE',
      headers: getHeaders(),
      body: JSON.stringify({ link_id: linkId }),
    })
    return handleApiError(response)
  },

  setPreferredSupplier: async (itemId, supplierId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/set-preferred-supplier/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ supplier: supplierId, link_id: supplierId }),
    })
    return handleApiError(response)
  },

  // Analytics endpoints
  getLowStock: async (companyId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-analytics/analytics/low-stock/?company_id=${companyId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getReorderSuggestions: async (companyId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-analytics/analytics/reorder-suggestions/?company_id=${companyId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getCategorySummary: async (companyId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-analytics/analytics/category-summary/?company_id=${companyId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getItemTypeDistribution: async (companyId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item-analytics/analytics/item-type-distribution/?company_id=${companyId}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}

/**
 * Bulk upload client. In the Excel template the Sub-Category dropdown narrows to
 * the children of whichever Category the row picked, and the server re-checks that
 * pairing regardless of what the file says.
 */
export const itemBulkApi = createBulkApi('/api/inventory-management/item/bulk')
