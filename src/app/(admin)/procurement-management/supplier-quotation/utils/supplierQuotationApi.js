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

export const supplierQuotationApi = {
  /**
   * Fetch utilities for dropdowns and filters
   * Supports: company_id
   */
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const companyId = params.companyId || params.company_id
    if (companyId) queryParams.set('company_id', companyId)

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/supplier-quotation/utils/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },

  /**
   * Fetch line item utilities (dropdown options)
   * Supports: company_id, rfq_id, supplier_quotation_id
   */
  getLineItemUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const companyId = params.companyId || params.company_id
    const rfqId = params.rfqId || params.rfq_id
    const supplierQuotationId = params.supplierQuotationId || params.supplier_quotation_id

    if (companyId) queryParams.set('company_id', companyId)
    if (rfqId) queryParams.set('rfq_id', rfqId)
    if (supplierQuotationId) queryParams.set('supplier_quotation_id', supplierQuotationId)

    const response = await fetch(`${API_BASE_URL}/api/procurement/utils/supplier-quotation-line-item/utils/?${queryParams.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch list of supplier quotations with optional filters and pagination
   */
  list: async (companyId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return

      let queryKey = key
      if (key === 'dateFrom') queryKey = 'date_from'
      else if (key === 'dateTo') queryKey = 'date_to'
      else if (key === 'companyId') queryKey = 'company_id'

      params.set(queryKey, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/fetch/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch details of a specific supplier quotation by ID
   */
  getDetails: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/${id}/detail/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Update supplier quotation details (PATCH)
   */
  update: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Mark supplier quotation as viewed
   */
  markAsViewed: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/${id}/mark-viewed/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Submit supplier quotation
   */
  submit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/${id}/submit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Cancel supplier quotation
   */
  cancel: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/${id}/cancel/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch audit history for a specific supplier quotation
   */
  getHistory: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/${id}/get-supplier-quotation-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch audit model history for all supplier quotations
   */
  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotations/get-supplier-quotation-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Create a new line item for supplier quotation
   */
  createLineItem: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotation-line-items/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Update a specific supplier quotation line item (PATCH)
   */
  updateLineItem: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotation-line-items/${id}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Delete a specific supplier quotation line item
   */
  deleteLineItem: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/supplier-quotation-line-items/${id}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Fetch audit history for a specific supplier quotation line item
   */
  getLineItemHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/supplier-quotation-line-items/${id}/get-supplier-quotation-line-item-history/`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },

  /**
   * Fetch audit model history for all supplier quotation line items
   */
  getLineItemModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/rfq/supplier-quotation-line-items/get-supplier-quotation-line-item-model-history/`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },
}
