import { ERP_BASE_URL } from '@/components/BaseURL'
import { erpRequest } from '@/store/erpRequest'

const API_BASE_URL = ERP_BASE_URL

const JSON_HEADERS = {
  'Content-Type': 'application/json',
}

const fetchWithCredentials = (url, options = {}) =>
  erpRequest({
    url,
    ...options,
  })

const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    throw new Error(error.error || error.detail || 'API request failed')
  }
  return response.json()
}

// ==================== UTILITIES ====================

export const utilsApi = {
  getJournalUtils: async () => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/accounting-utils/journal/utils/`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  getCompanyCurrencies: async (companyId) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/accounting-utils/journal/utils/?company_id=${companyId}`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },
}

// ==================== JOURNAL ====================

export const voucherTypeApi = {
  getAll: async (companyId) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/journal/fetch-journals/?company_id=${companyId}`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/accounting/journal/${id}/get-journal-history/`
      : `${API_BASE_URL}/api/accounting/journal/get-journal-model-history/`
    const response = await fetchWithCredentials(url, { headers: JSON_HEADERS })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/journal/create-journal/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  update: async (id, data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/journal/${id}/update-journal/`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  // console.logs removed
  delete: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/journal/${id}/delete-journal/`, {
      method: 'DELETE',
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },
}
