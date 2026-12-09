import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { downloadBlobResponse } from '@/utils/downloadBlob'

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
    page_size,
    pageSize,
  } = {}) => {
    const queryParams = new URLSearchParams()

    const resolvedCompanyId = companyId || company_id
    if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId)

    if (mess_fooding_id) queryParams.append('mess_fooding_id', mess_fooding_id)
    if (pay_period_id) queryParams.append('pay_period_id', pay_period_id)
    if (status && status !== 'all') queryParams.append('status', status)
    if (search) queryParams.append('search', search)
    if (page) queryParams.append('page', page)

    const resolvedPageSize = page_size ?? pageSize ?? 20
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

  // Bulk actions report per header: `{ results: [{ id, location, pay_period, success, message }],
  // success_count, failed_count, message }`. One header failing never stops the others.
  bulkSubmit: async ({ companyId, ids }) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/bulk-submit/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ company_id: companyId, ids }),
    })
    return handleApiError(response)
  },

  bulkFinalize: async ({ companyId, ids }) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/bulk-finalize/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ company_id: companyId, ids }),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-header/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  exportPdf: async (paramsOrId = {}) => {
    let params = {}
    if (typeof paramsOrId === 'object' && paramsOrId !== null) {
      params = paramsOrId
    } else if (paramsOrId) {
      params = { mess_fooding_header_id: paramsOrId }
    }
    const query = new URLSearchParams()
    if (params.pay_period_id) query.append('pay_period_id', params.pay_period_id)
    if (params.mess_fooding_header_id) query.append('mess_fooding_header_id', params.mess_fooding_header_id)
    if (params.company_id) query.append('company_id', params.company_id)

    Object.entries(params).forEach(([key, value]) => {
      if (!['pay_period_id', 'mess_fooding_header_id', 'company_id'].includes(key)) {
        if (value !== undefined && value !== null && value !== '') {
          query.append(key, String(value))
        }
      }
    })

    const url = `${API_BASE_URL}/api/mess-fooding/mess-fooding-header/export-pdf/${query.toString() ? `?${query.toString()}` : ''}`
    const response = await fetch(url, { headers: getHeaders() })
    return downloadBlobResponse(response)
  },

  // Pay-period summary PDF: a disbursement summary page, then each location's report.
  // `mess_fooding_header_ids` is comma-separated; left out, every header of the period is included.
  exportSummaryPdf: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-header/export-summary-pdf/?${query.toString()}`,
      { headers: getHeaders() },
    )
    return downloadBlobResponse(response, 'Mess_Fooding_Summary.pdf')
  },

  getModelHistory: async (params = {}) => {
    const query = typeof params === 'object' && params !== null ? new URLSearchParams(params).toString() : ''
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-header/model-history/${query ? `?${query}` : ''}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },
}
