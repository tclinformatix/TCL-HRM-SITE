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
    let message = error.error || error.detail

    if (!message && typeof error === 'object' && error !== null) {
      const messages = []
      Object.entries(error).forEach(([key, val]) => {
        const fieldName = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        if (Array.isArray(val)) {
          messages.push(`${fieldName}: ${val.join(', ')}`)
        } else if (typeof val === 'string') {
          messages.push(`${fieldName}: ${val}`)
        } else {
          messages.push(`${fieldName}: ${JSON.stringify(val)}`)
        }
      })
      if (messages.length > 0) {
        message = messages.join(' | ')
      }
    }

    if (!message) {
      message = 'API request failed'
    }

    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const termsAndConditionsApi = {
  getUtils: async (companyId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/utility-informations/${params.toString() ? `?${params.toString()}` : ''}`, {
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

    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/list/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/${pk}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/${pk}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/terms-and-conditions/model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
