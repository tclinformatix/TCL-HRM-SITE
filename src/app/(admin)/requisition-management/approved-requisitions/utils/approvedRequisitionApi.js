import { ERP_BASE_URL } from '@/components/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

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
    console.error(error)
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const approvedRequisitionApi = {
  /**
   * Fetch approved requisitions from backend.
   * Maps query parameters like page, page_size, search, approval_date_from, and approval_date_to.
   */
  get: async (pageSize, page = 1, search, filters = {}) => {
    const params = new URLSearchParams({
      status: 'APPROVED',
      page_size: String(pageSize),
      page: String(page),
    })

    if (search) {
      params.set('search', search)
    }

    // Append approval date filters and other query parameters if set
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value))
      }
    })

    const response = await fetch(
      `${API_BASE_URL}/api/requisition-management/requisitions/fetch-requisitions/?${params.toString()}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },

  /**
   * Fetch history for requisitions (audit trail).
   */
  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/requisition-management/requisitions/${id}/get-history/`
      : `${API_BASE_URL}/api/requisition-management/requisitions/get-model-history/`
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },

  /**
   * Fetch company, status/priority and optional projects/employees using company_id.
   */
  getManagementUtils: async (companyId = null) => {
    let url = `${API_BASE_URL}/api/requisition-management/requisition-management-utils/informations/utils/`
    if (companyId) {
      url += `?company_id=${companyId}`
    }
    const response = await fetch(url, { headers: getHeaders() })
    return handleApiError(response)
  },
}
