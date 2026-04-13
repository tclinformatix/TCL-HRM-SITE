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

/**
 * Handle API errors
 */
const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    throw new Error(error.error || error.detail || 'API request failed')
  }
  return response.json()
}

// ==================== ACCOUNT (CHART OF ACCOUNTS) ====================

export const accountApi = {
  /**
   * Get all accounts
   */
  getAll: async (companyId = null) => {
    const url = companyId
      ? `${API_BASE_URL}/api/accounting/account/get-accounts/?company_uuid=${companyId}`
      : `${API_BASE_URL}/api/accounting/account/get-accounts/`
    const response = await fetchWithCredentials(url, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Get utility information (companies, account types, etc.)
   * @param {string} companyId - Optional company ID to get COA type info
   */
  getUtils: async (companyId = null) => {
    const url = companyId
      ? `${API_BASE_URL}/api/accounting/accounting-utils/account/utils/?company_uuid=${companyId}`
      : `${API_BASE_URL}/api/accounting/accounting-utils/account/utils/`
    const response = await fetchWithCredentials(url, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Get COA Entity IDs based on entity type
   * @param {string} companyId - Company ID
   * @param {string} entityType - COA Entity Type (e.g., 'branch', 'department', etc.)
   */
  getCoaEntityIds: async (companyId, entityType) => {
    const url = `${API_BASE_URL}/api/accounting/account/get-entity/?company_uuid=${companyId}&entity_type=${entityType}`
    const response = await fetchWithCredentials(url, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Create account
   */
  create: async (data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/account/create-account/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Update account
   */
  update: async (id, data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/account/${id}/update-account/`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Delete account
   */
  delete: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/account/${id}/delete-account/`, {
      method: 'DELETE',
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Get account history
   */
  getHistory: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/account/${id}/get-account-history/`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Get model history
   */
  getModelHistory: async () => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/account/get-account-model-history/`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Sync Chart of Accounts
   */
  syncCOA: async (data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/accounting/account/sync-coa/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },
}
