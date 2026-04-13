import { ERP_BASE_URL } from '@/components/BaseURL'

const API_BASE_URL = ERP_BASE_URL

/**
 * Get authorization headers
 */
const getHeaders = () => ({
  'Content-Type': 'application/json',
})

const fetchWithCredentials = (url, options = {}) =>
  fetch(url, {
    ...options,
    credentials: 'include',
  })

/**
 * Handle API errors
 */
const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    console.error(error)
    const message = error.error || error.detail || 'API request failed'
    // Extract the human-readable string from Python repr of non_field_errors, e.g.:
    // "... {'non_field_errors': [ErrorDetail(string='Some message.', code='invalid')]}"
    const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const assetCategoryApi = {
  getUtils: async (companyId) => {
    const response = await fetchWithCredentials(
      `${API_BASE_URL}/api/asset-management/utils/category/utils${companyId ? `?company_id=${companyId}` : ''}`,
      {
        credentials: 'include',
      },
    )
    return handleApiError(response)
  },

  get: async (compId, pageSize, page = 1, search) => {
    const response = await fetchWithCredentials(
      `${API_BASE_URL}/api/asset-management/category/list/?company_id=${compId}&page_size=${pageSize}&page=${page}${search ? `&search=${search}` : ''}`,
      { credentials: 'include' },
    )
    return handleApiError(response)
  },

  getById: async (categoryId) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/asset-management/category/${categoryId}/detail/`, {
      credentials: 'include',
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/asset-management/category/create/`, {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/asset-management/category/${id}/update/`, {
      method: 'PUT',
      credentials: 'include',
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/asset-management/category/${id}/delete/`, {
      method: 'DELETE',
      credentials: 'include',
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/asset-management/category/${id}/get-asset-category-history/`
      : `${API_BASE_URL}/api/asset-management/category/get-asset-category-model-history/`
    const response = await fetchWithCredentials(url)
    return handleApiError(response)
  },
}
