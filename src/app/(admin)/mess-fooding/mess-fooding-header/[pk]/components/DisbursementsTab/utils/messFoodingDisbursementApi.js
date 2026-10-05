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
    console.error('[messFoodingDisbursementApi Error]', error)
    let message = error.error || error.detail || error.message
    if (!message && error.non_field_errors) {
      message = Array.isArray(error.non_field_errors)
        ? error.non_field_errors.join(' ')
        : String(error.non_field_errors)
    }
    if (!message && typeof error === 'object') {
      const firstVal = Object.values(error)[0]
      if (Array.isArray(firstVal)) message = firstVal.join(' ')
      else if (typeof firstVal === 'string') message = firstVal
    }
    if (!message) message = 'API request failed'

    const nonFieldMatch = typeof message === 'string' ? message.match(/non_field_errors.*?string='([^']+)'/) : null
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const messFoodingDisbursementApi = {
  getUtils: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })

    const url = `${API_BASE_URL}/api/mess-fooding/mess-fooding-util/mess-fooding-credited-util/${query.toString() ? `?${query.toString()}` : ''}`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  get: async ({
    companyId,
    company_id,
    location_id,
    mess_fooding_header_id,
    pay_period_id,
    status,
    start_date,
    end_date,
    search,
    page = 1,
    page_size,
    pageSize,
  } = {}) => {
    const queryParams = new URLSearchParams()

    const resolvedCompanyId = companyId || company_id
    if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId)

    if (location_id) queryParams.append('location_id', location_id)
    if (mess_fooding_header_id) queryParams.append('mess_fooding_header_id', mess_fooding_header_id)
    if (pay_period_id) queryParams.append('pay_period_id', pay_period_id)
    if (status) queryParams.append('status', status)
    if (start_date) queryParams.append('start_date', start_date)
    if (end_date) queryParams.append('end_date', end_date)
    if (search) queryParams.append('search', search)
    if (page) queryParams.append('page', String(page))

    const resolvedPageSize = page_size ?? pageSize ?? 20
    if (resolvedPageSize) queryParams.append('page_size', String(resolvedPageSize))

    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/list/?${queryParams.toString()}`,
      { headers: getHeaders() }
    )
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

    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/list/?${params.toString()}`, {
      headers: getHeaders(),
    })

    return handleApiError(response)
  },

  getDetail: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/${id}/details/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async (params = {}) => {
    const query = typeof params === 'object' && params !== null ? new URLSearchParams(params).toString() : ''
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-credited/model-history/${query ? `?${query}` : ''}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },
}
