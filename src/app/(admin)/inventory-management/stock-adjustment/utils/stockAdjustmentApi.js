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
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

/** The name the backend put on the export, so a download keeps it. */
const getDownloadFilename = (response) => {
  const contentDisposition = response.headers.get('content-disposition') || ''
  const encodedMatch = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim().replace(/^['"]|['"]$/g, ''))
    } catch {
      return encodedMatch[1].trim().replace(/^['"]|['"]$/g, '')
    }
  }

  const filenameMatch = contentDisposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  return (filenameMatch?.[1] || filenameMatch?.[2] || '').trim()
}

export const stockAdjustmentApi = {
  /**
   * Opens the receipt through the Next `/api/pdf-preview` proxy rather than a blob
   * URL, so the new tab has a real URL and the viewer's Download button saves the
   * backend's filename instead of a UUID. `DetailsActionsRenderer` picks this up
   * when given `exportPdfInNewTab`.
   */
  pdfPreviewSource: 'stock-adjustment',

  /**
   * Export a stock adjustment as a PDF receipt.
   *
   * Kept alongside `pdfPreviewSource` for callers that need the bytes themselves
   * (a direct download, or a preview opened outside DetailsActionsRenderer).
   */
  exportPdf: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment-export/pdf/?adjustment_id=${pk}`,
      { headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` } }
    )
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || error.detail || 'Failed to export the stock adjustment receipt to PDF.')
    }
    return {
      blob: await response.blob(),
      filename: getDownloadFilename(response),
    }
  },

  getUtils: async (companyId = '', warehouseId = '', itemId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    if (warehouseId) {
      params.set('warehouse_id', warehouseId)
    }
    if (itemId) {
      params.set('item_id', itemId)
    }
    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/utils/${query ? `?${query}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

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
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getDetails: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLines: async (id, pageSize = 20, page = 1, search = '') => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })
    if (search) {
      params.set('search', search)
    }
    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/fetch-lines/${query ? `?${query}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/create/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  updateHeader: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  deleteAdjustment: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  addLine: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/lines/add/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  updateLine: async (id, lineId, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/lines/${lineId}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  deleteLine: async (id, lineId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/lines/${lineId}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  submitApproval: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/submit-approval/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({}),
      }
    )
    return handleApiError(response)
  },

  reject: async (id, reason) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/reject/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ rejection_reason: reason }),
      }
    )
    return handleApiError(response)
  },

  reverse: async (id, reason) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/reverse/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ reversal_reason: reason }),
      }
    )
    return handleApiError(response)
  },

  getHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${id}/get-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/get-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineHistory: async (linePk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/${linePk}/get-line-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/adjustment/stock-adjustment/get-line-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
