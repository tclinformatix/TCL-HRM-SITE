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
    console.error('[messFoodingDebitedApi Error]', error)
    const message = error.error || error.detail || error.message || 'API request failed'
    const nonFieldMatch = typeof message === 'string' ? message.match(/non_field_errors.*?string='([^']+)'/) : null
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const messFoodingDebitedApi = {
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

  get: async ({
    companyId,
    company_id,
    location_id,
    mess_fooding_header_id,
    employee_id,
    pay_period_id,
    status,
    start_date,
    end_date,
    search,
    page = 1,
    pageSize = 20,
    page_size,
  } = {}) => {
    const queryParams = new URLSearchParams()

    const resolvedCompanyId = companyId || company_id
    if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId)

    if (location_id) queryParams.append('location_id', location_id)
    if (mess_fooding_header_id) queryParams.append('mess_fooding_header_id', mess_fooding_header_id)
    if (employee_id) queryParams.append('employee_id', employee_id)
    if (pay_period_id) queryParams.append('pay_period_id', pay_period_id)
    if (status) queryParams.append('status', status)
    if (start_date) queryParams.append('start_date', start_date)
    if (end_date) queryParams.append('end_date', end_date)
    if (search) queryParams.append('search', search)
    if (page) queryParams.append('page', String(page))

    const resolvedPageSize = pageSize || page_size
    if (resolvedPageSize) queryParams.append('page_size', String(resolvedPageSize))

    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/list/?${queryParams.toString()}`,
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

    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/list/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetail: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/details/`, {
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

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${pk}/history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async (params = {}) => {
    const query = new URLSearchParams(params).toString()
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/model-history/${query ? `?${query}` : ''}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },

  submitMessFoodingHeader: async (headerPk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${headerPk}/submit/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  submit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${id}/submit/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  finalizeMessFoodingHeader: async (headerPk) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${headerPk}/finalize/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  finalize: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/${id}/finalize/`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  bulkUpload: async (formData) => {
    const token = secureTokenManager.getToken('access_token')
    const response = await fetch(`${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/bulk-upload/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    })
    return handleApiError(response)
  },

  bulkDownloadTemplate: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/bulk-download-template/?${query.toString()}`,
      { headers: getHeaders() }
    )

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to download template' }))
      throw new Error(error.error || error.detail || 'Failed to download template')
    }

    const blob = await response.blob()
    const contentDisposition = response.headers.get('content-disposition')
    let filename = 'bulk_upload_template.xlsx'
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1].replace(/['"]/g, '').trim()
      }
    }
    return { blob, filename }
  },

  exportPdf: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/export-pdf/?${query.toString()}`,
      { headers: getHeaders() }
    )

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export PDF' }))
      throw new Error(error.error || error.detail || 'Failed to export PDF')
    }

    const blob = await response.blob()
    const contentDisposition = response.headers.get('content-disposition')
    let filename = 'mess_fooding_debited.pdf'
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1].replace(/['"]/g, '').trim()
      }
    }
    return { blob, filename }
  },

  exportExcel: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })
    let response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/export-excel/?${query.toString()}`,
      { headers: getHeaders() }
    )

    if (response.status === 404) {
      response = await fetch(
        `${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/bulk-download-template/?${query.toString()}`,
        { headers: getHeaders() }
      )
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export Excel' }))
      throw new Error(error.error || error.detail || 'Failed to export Excel')
    }

    const blob = await response.blob()
    const contentDisposition = response.headers.get('content-disposition')
    let filename = 'mess_fooding_debited.xlsx'
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1].replace(/['"]/g, '').trim()
      }
    }
    return { blob, filename }
  },

  getDisbursementSummary: async (params = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })
    const response = await fetch(
      `${API_BASE_URL}/api/mess-fooding/mess-fooding-debited/summary/?${query.toString()}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },
}

// Backward-compatible alias
export const messFoodingCollectionApi = messFoodingDebitedApi
