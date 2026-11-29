import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { utilsQuery, utilsQueryString } from '@/utils/utilsFetcher'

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
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const stockManagementApi = {
  // Balance utils
  getBalanceUtils: async (params = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/stock/balance/utils/${utilsQueryString(utilsQuery(params))}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  // Balance fetch
  fetchBalance: async (companyId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/stock/balance/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  // Ledger utils
  getLedgerUtils: async (params = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/stock/ledger/utils/${utilsQueryString(utilsQuery(params))}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  // Ledger fetch
  fetchLedger: async (companyId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })

    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/stock/ledger/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  // Analytics - Valuation
  fetchValuation: async (companyId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })
    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/stock/analytics/valuation/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  // Analytics - Aging
  fetchAging: async (companyId, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
    })
    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/stock/analytics/aging/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  // Analytics - ABC
  fetchABC: async (companyId, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
    })
    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      params.set(key, String(value))
    })
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/stock/analytics/abc/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  // Analytics - GL Reconciliation
  fetchGLRecon: async (companyId) => {
    const params = new URLSearchParams({
      company_id: companyId,
    })
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/stock/analytics/gl-reconciliation/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  // Analytics utils
  getAnalyticsUtils: async (params = {}) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/stock/analytics/utils/${utilsQueryString(utilsQuery(params))}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
