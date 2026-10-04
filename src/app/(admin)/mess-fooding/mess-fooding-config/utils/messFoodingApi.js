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
  getUtils: async (paramsOrCompanyId = {}) => {
    const params = new URLSearchParams()

    if (!paramsOrCompanyId) {
      params.set('static', 'true')
    } else if (typeof paramsOrCompanyId === 'string' || typeof paramsOrCompanyId === 'number') {
      params.set('company_id', String(paramsOrCompanyId))
      params.set('location', 'true')
    } else if (typeof paramsOrCompanyId === 'object') {
      const keys = Object.keys(paramsOrCompanyId)
      if (keys.length === 0) {
        params.set('static', 'true')
      } else {
        Object.entries(paramsOrCompanyId).forEach(([key, value]) => {
          if (value === undefined || value === null || value === '') return
          const paramKey = key === 'company' || key === 'companyId' ? 'company_id' : key
          params.set(paramKey, String(value))
        })
      }
    }

    const query = params.toString()
    const url = `${API_BASE_URL}/api/mess-fooding/mess-fooding-util/util/${query ? `?${query}` : ''}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  get: async (firstArg, page = 1, filters = {}) => {
    const params = new URLSearchParams()

    if (firstArg && typeof firstArg === 'object') {
      // Called with passAsObject: true from useFetchList: { companyId, page, pageSize, filters, search }
      const {
        companyId,
        company_id,
        page: p = 1,
        pageSize: ps = 20,
        page_size,
        search,
        filters: filterObj = {},
      } = firstArg

      const resolvedCompany = companyId || company_id
      if (resolvedCompany) params.set('company_id', String(resolvedCompany))

      params.set('page', String(p))
      params.set('page_size', String(page_size || ps))

      if (search) params.set('search', String(search))

      Object.entries(filterObj).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          params.set(k, String(v))
        }
      })
    } else {
      // Positional call support
      let resolvedPageSize = 20
      let resolvedPage = 1
      let resolvedFilters = {}

      if (typeof firstArg === 'number' && firstArg > 100) {
        params.set('company_id', String(firstArg))
        resolvedPageSize = typeof page === 'number' ? page : 20
        resolvedPage = typeof filters === 'number' ? filters : 1
      } else {
        resolvedPageSize = firstArg || 20
        resolvedPage = page || 1
        resolvedFilters = filters || {}
      }

      params.set('page_size', String(resolvedPageSize))
      params.set('page', String(resolvedPage))

      Object.entries(resolvedFilters).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return
        params.set(key, String(value))
      })
    }

    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding/list/?${params.toString()}`, {
      headers: getHeaders(),
    })

    return handleApiError(response)
  },

  list: async (...args) => messFoodingApi.get(...args),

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
}