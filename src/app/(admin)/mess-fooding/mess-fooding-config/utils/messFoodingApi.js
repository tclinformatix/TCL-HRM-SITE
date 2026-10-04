import BaseURL from '@/components/utils/BaseURL'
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
    const message = error.error || error.detail || error.message || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : (typeof message === 'string' ? message : JSON.stringify(message)))
    err.status = response.status
    throw err
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const messFoodingApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    if (typeof params === 'string' || typeof params === 'number') {
      query.set('company_id', String(params))
      query.set('location', 'true')
    } else if (params && typeof params === 'object') {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          const apiKey = key === 'company' || key === 'companyId' ? 'company_id' : key
          query.set(apiKey, String(value))
        }
      })
    }

    const url = `${API_BASE_URL}/api/mess-fooding/mess-fooding-util/util/${query.toString() ? `?${query.toString()}` : ''}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  get: async ({
    companyId,
    company_id,
    location_id,
    search,
    page = 1,
    pageSize = 20,
    page_size,
  } = {}) => {
    const queryParams = new URLSearchParams()

    const resolvedCompanyId = companyId || company_id
    if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId)

    if (location_id) queryParams.append('location_id', location_id)
    if (search) queryParams.append('search', search)
    if (page) queryParams.append('page', page)

    const resolvedPageSize = pageSize || page_size
    if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize)

    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding/list/?${queryParams.toString()}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding/${id}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async (params = {}) => {
    const query = typeof params === 'object' && params !== null ? new URLSearchParams(params).toString() : ''
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding/model-history/${query ? `?${query}` : ''}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },
}