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
    let message = error.error || error.detail

    if (!message && typeof error === 'object' && error !== null) {
      const messages = []
      Object.entries(error).forEach(([key, val]) => {
        const fieldName = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        if (Array.isArray(val)) {
          messages.push(`${fieldName}: ${val.join(', ')}`)
        } else if (typeof val === 'string') {
          messages.push(`${fieldName}: ${val}`)
        } else {
          messages.push(`${fieldName}: ${JSON.stringify(val)}`)
        }
      })
      if (messages.length > 0) {
        message = messages.join(' | ')
      }
    }

    if (!message) {
      message = 'API request failed'
    }

    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const rfqApi = {
  /**
   * Fetch utilities/dropdown options for RFQs
   * Supports: company_id
   */
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const companyId = params.companyId || params.company_id
    if (companyId) queryParams.set('company_id', companyId)

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/rfq/utils/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Vendors ranked by how much of this RFQ's items they can deliver.
   *
   * Pass the RFQ source (a raised requisition, a PO, or an existing RFQ) and the
   * backend resolves its items, then matches them against each vendor's tagged
   * capabilities on three tiers (exact item / sub-category / category).
   *
   * -> { items: [{id, label, sku}], suppliers: [{ id, vendor_name, matched_count,
   *      total_items, coverage_pct, match_level, matched_items, other_capability_count,
   *      is_preferred_any }] }
   */
  getCapableVendors: async ({ companyId, raisedForPoId, poId, rfqId } = {}) => {
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', companyId)
    if (raisedForPoId) params.set('raised_for_po_id', raisedForPoId)
    if (poId) params.set('po_id', poId)
    if (rfqId) params.set('rfq_id', rfqId)

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/rfq/capable-vendors/?${params.toString()}`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },

  /**
   * Fetch list of RFQs with pagination and optional filters
   */
  list: async (companyId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return

      // Map camelCase to snake_case query parameter names
      let queryKey = key
      if (key === 'dateFrom') queryKey = 'date_from'
      else if (key === 'dateTo') queryKey = 'date_to'
      else if (key === 'raisedRequisitionForPo') queryKey = 'raised_requisition_for_po'

      params.set(queryKey, String(value))
    })

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch details of a specific RFQ by ID
   */
  getDetails: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/${id}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Raise RFQ from Requisition (creation mode 1)
   */
  raiseFromRequisition: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/raise-from-requisition/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Raise RFQ from PO (creation mode 2)
   */
  raiseFromPo: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/raise-from-po/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Update RFQ details (PATCH)
   */
  update: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/${id}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Cancel an RFQ
   */
  cancel: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/${id}/cancel/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch status history / status transaction log for an RFQ
   */
  getStatusHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/${id}/status-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Publish an RFQ
   */
  publish: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/${id}/publish/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch audit history for a specific RFQ
   */
  getHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/${id}/get-rfq-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch global model history for RFQs
   */
  getModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfqs/get-rfq-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
  /**
   * Update RFQ Line Item (PATCH)
   */
  updateLineItem: async (lineItemId, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfq-line-items/${lineItemId}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch audit history for a specific RFQ line item
   */
  getLineItemHistory: async (lineItemId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfq-line-items/${lineItemId}/get-rfq-line-item-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch audit model history for all RFQ line items
   */
  getLineItemModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/rfq-line-items/get-rfq-line-item-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
