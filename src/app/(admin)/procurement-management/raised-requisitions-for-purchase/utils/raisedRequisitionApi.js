import { ERP_BASE_URL } from '@/components/utils/BaseURL'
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
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const raisedRequisitionApi = {
  /**
   * Fetch raised requisitions list with optional filters and pagination
   */
  list: async (companyId, pageSize = 10, page = 1, filters = {}) => {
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
      `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch details of a specific raised requisition by ID
   */
  getDetails: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/${id}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Create/raise a new requisition for purchase order
   * Supports both body types (entire requisition or selected line items)
   */
  create: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/raise-for-po/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Update remarks/fields on a raised requisition record
   */
  update: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/${id}/update/`,
      {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Delete a raised requisition record
   */
  delete: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/${id}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch the status history/timeline for a specific raised requisition record
   */
  getStatusHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/${id}/status-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch utilities for dropdowns (status breakdown, companies, requisitions, suppliers, employees, currencies, requisition_lines)
   * @param {Object} params
   * @param {string} [params.companyId] - Filter by company UUID to get requisitions
   * @param {string} [params.requisitionId] - Filter by requisition UUID to get lines, suppliers, currencies, employees
   */
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const companyId = params.companyId || params.company_id
    const requisitionId = params.requisitionId || params.requisition_id

    if (companyId) queryParams.set('company_id', companyId)
    if (requisitionId) queryParams.set('requisition_id', requisitionId)

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/requisition-raised-for-po/utils/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch history. If ID is provided, fetches status history for that record.
   * If no ID is provided, fetches global status history.
   */
  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/${id}/status-history/`
      : `${API_BASE_URL}/api/procurement/purchase-order/raised-for-po/get-requisition-raised-for-po-model-history/`
    const response = await fetch(url, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },
}
