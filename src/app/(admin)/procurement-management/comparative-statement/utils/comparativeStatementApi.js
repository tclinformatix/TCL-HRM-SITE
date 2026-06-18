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

export const comparativeStatementApi = {
  /**
   * Fetch utilities/dropdown options for Comparative Statements (CS)
   * Supports: company_id
   */
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const companyId = params.companyId || params.company_id
    const rfqId = params.rfqId || params.rfq_id

    if (companyId) queryParams.set('company_id', companyId)
    if (rfqId) queryParams.set('rfq_id', rfqId)

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/comparision-cs/utils/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
      {
        headers: getHeaders(),
      },
    )
    return handleApiError(response)
  },

  /**
   * Fetch list of Comparative Statements with pagination and optional filters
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

      params.set(queryKey, String(value))
    })

    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/fetch/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Create Comparative Statement (CS)
   */
  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Fetch details of a specific Comparative Statement by ID
   */
  getDetails: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/${id}/detail/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Award all lines to a supplier
   */
  awardAllToSupplier: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/${id}/award-all-to-supplier/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Award single RFQ line
   */
  awardLine: async (id, data) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/${id}/award-line/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Submit Comparative Statement
   */
  submit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/${id}/submit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Re-draft Comparative Statement
   */
  reDraft: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/${id}/re-draft/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Resubmit Comparative Statement (points to submit endpoint)
   */
  resubmit: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/${id}/submit/`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Get record-level audit history for a comparative statement
   */
  getHistory: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/${id}/get-comparision-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Get model-level audit history for comparative statements
   */
  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/rfq/comparisons/get-comparision-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Export Comparative Statement to PDF
   */
  exportPdf: async (id) => {
    const response = await fetch(`${API_BASE_URL}/api/procurement/reports/comparative-statement-export/pdf/?comparison_id=${id}`, {
      headers: getHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export PDF' }))
      throw new Error(error.error || error.detail || 'Failed to export PDF')
    }
    return response.blob()
  },
}
