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
    console.error('[messFoodingHeaderApi Error]', error)
    const message = error.error || error.detail || error.message || 'API request failed'
    const nonFieldMatch = typeof message === 'string' ? message.match(/non_field_errors.*?string='([^']+)'/) : null
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const messFoodingHeaderApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })

    const url = `${API_BASE_URL}/api/mess-fooding/mess-fooding-util/mess-fooding-header-util/${query.toString() ? `?${query.toString()}` : ''}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  get: async ({
    companyId,
    company_id,
    mess_fooding_id,
    pay_period_id,
    status,
    search,
    page = 1,
    pageSize = 20,
    page_size,
  } = {}) => {
    const queryParams = new URLSearchParams()

    const resolvedCompanyId = companyId || company_id
    if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId)

    if (mess_fooding_id) queryParams.append('mess_fooding_id', mess_fooding_id)
    if (pay_period_id) queryParams.append('pay_period_id', pay_period_id)
    if (status && status !== 'all') queryParams.append('status', status)
    if (search) queryParams.append('search', search)
    if (page) queryParams.append('page', page)

    const resolvedPageSize = pageSize || page_size
    if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize)

    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-header/list/?${queryParams.toString()}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/${id}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  submit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/${id}/submit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  finalize: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/${id}/finalize/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/${id}/history/`, {
        headers: getHeaders(),
      })
      if (!response.ok) return []
      return await response.json()
    } catch {
      return []
    }
  },

  getModelHistory: async (params = {}) => {
    try {
      const query = new URLSearchParams(params).toString()
      const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/history/${query ? `?${query}` : ''}`, {
        headers: getHeaders(),
      })
      if (!response.ok) return []
      return await response.json()
    } catch {
      return []
    }
  },
}
