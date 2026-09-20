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
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const physicalCountApi = {
  getUtils: async (companyId = '', warehouseId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    // With a warehouse, the response also lists `available_items` (in stock there).
    if (warehouseId) {
      params.set('warehouse_id', warehouseId)
    }
    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/utils/${query ? `?${query}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  list: async (companyId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value))
      }
    })

    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/fetch/${query ? `?${query}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getDetails: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/${id}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  create: async (payload) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/create/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      }
    )
    return handleApiError(response)
  },

  takeSnapshot: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/${id}/snapshot/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  generateAdjustment: async (id, payload) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/${id}/generate-adjustment/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: payload ? JSON.stringify(payload) : undefined,
      }
    )
    return handleApiError(response)
  },

  getHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/${id}/get-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/get-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineHistory: async (linePk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/${linePk}/get-line-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/physical-count/get-line-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
