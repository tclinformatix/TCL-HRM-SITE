import BaseURL from '@/components/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = BaseURL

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
    // Extract error message from API response
    const message = error.error || error.detail || 'API request failed'
    
    // Some backend errors might be nested or have specific formats
    // Handle Django non_field_errors if they come back as a string
    if (typeof message === 'string') {
      const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/)
      throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    }
    
    // If it's an object with field-specific errors, stringify it or handle it in the component
    throw new Error(JSON.stringify(error))
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const messFoodingCollectionApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })

    const url = `${API_BASE_URL}/api/mess-fooding/mess-fooding-util/mess-fooding-debited-util/${query.toString() ? `?${query.toString()}` : ''}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  list: async (pageSize, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/list/?${params.toString()}`, {
      headers: getHeaders(),
    })

    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${id}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  bulkUpload: async (formData) => {
    // For FormData, we must NOT set Content-Type manually, the browser will set it with the boundary
    const headers = getHeaders()
    delete headers['Content-Type']

    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/bulk-upload/`, {
      method: 'POST',
      headers,
      body: formData,
    })
    return handleApiError(response)
  },

  submitHeader: async (headerId) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${headerId}/submit/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  finalizeHeader: async (headerId) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${headerId}/finalize/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  bulkDownloadTemplate: async (params) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, String(value))
    })
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/bulk-download-template/?${query.toString()}`, {
      headers: getHeaders(),
    })
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to download template' }))
      throw new Error(error.error || error.detail || 'Failed to download template')
    }

    return response.blob()
  },
  
  exportPdf: async (params) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, String(value))
    })
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/export-pdf/?${query.toString()}`, {
      headers: getHeaders(),
    })
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export PDF' }))
      throw new Error(error.error || error.detail || 'Failed to export PDF')
    }

    return response.blob()
  },
}
