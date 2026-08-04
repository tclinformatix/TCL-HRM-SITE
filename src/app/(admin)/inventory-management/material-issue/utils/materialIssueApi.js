import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { createBulkApi } from '@/components/bulk/bulkUploadApi'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = ERP_BASE_URL

export const materialIssueBulkApi = createBulkApi(
  '/api/inventory-management/issue/material-issue/bulk',
)

//: The three creation shapes. Which one a file uses decides what the issue is
//: traceable to, so they are separate templates rather than one with a mode column.
export const MATERIAL_ISSUE_BULK_SPECS = {
  freeform: 'material-issue-freeform',
  requisition: 'material-issue-requisition',
  grn: 'material-issue-grn',
}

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

const LOOKUP_BASE = `${API_BASE_URL}/api/inventory-management/issue/material-issue/lookups`

/**
 * Calls one of the material-issue module's own lookup endpoints.
 *
 * These are served by material-issue (not by the purchase-order / GRN / item modules)
 * so a user holding only `material-issue` permissions can still populate every dropdown
 * on this screen without a 403.
 *
 * Shaped for UniversalSearchableDropdown's `fetchOptions` prop: it calls
 * (search, page) and expects { results, next } back, driving its built-in debounce and
 * infinite scroll. Never fetch a whole table to fill a dropdown.
 */
const lookup = async (path, params = {}, search = '', page = 1) => {
  const query = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    query.set(key, String(value))
  })
  if (search) query.set('search', search)
  query.set('page', String(page || 1))

  const response = await fetch(`${LOOKUP_BASE}/${path}/?${query.toString()}`, {
    headers: getHeaders(),
  })
  return handleApiError(response)
}

export const materialIssueApi = {
  // Paginated, searchable picker sources — one per dropdown on this screen.
  lookups: {
    companies: (search, page) => lookup('companies', {}, search, page),
    projects: (params, search, page) => lookup('projects', params, search, page),
    warehouses: (params, search, page) => lookup('warehouses', params, search, page),
    costCenters: (params, search, page) => lookup('cost-centers', params, search, page),
    requisitions: (params, search, page) => lookup('requisitions', params, search, page),
    purchaseOrders: (params, search, page) => lookup('purchase-orders', params, search, page),
    grns: (params, search, page) => lookup('grns', params, search, page),
    items: (params, search, page) => lookup('items', params, search, page),
    bins: (params, search, page) => lookup('bins', params, search, page),
    batches: (params, search, page) => lookup('batches', params, search, page),
  },

  /**
   * Opens the receipt through the Next `/api/pdf-preview` proxy rather than a blob
   * URL, so the new tab has a real URL and the viewer's Download button saves the
   * backend's filename instead of a UUID. `DetailsActionsRenderer` picks this up
   * when given `exportPdfInNewTab`.
   */
  pdfPreviewSource: 'material-issue',

  /**
   * Export a material issue as a PDF receipt.
   *
   * Kept alongside `pdfPreviewSource` for callers that need the bytes themselves
   * (a direct download, or a preview opened outside DetailsActionsRenderer).
   */
  exportPdf: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue-export/pdf/?issue_id=${pk}`,
      { headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` } }
    )
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || error.detail || 'Failed to export the material issue receipt to PDF.')
    }
    return {
      blob: await response.blob(),
      filename: getDownloadFilename(response),
    }
  },

  getUtils: async (companyId = '', projectCode = '', requisitionId = '', warehouseId = '', itemId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    if (projectCode) {
      params.set('project_code', projectCode)
    }
    if (requisitionId) {
      params.set('requisition_id', requisitionId)
    }
    if (warehouseId) {
      params.set('warehouse_id', warehouseId)
    }
    if (itemId) {
      params.set('item_id', itemId)
    }
    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/utils/${query ? `?${query}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  list: async (companyId, pageSize = 20, page = 1, filters = {}) => {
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
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getDetails: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  fetchLines: async (id, pageSize = 20, page = 1, search = '') => {
    const params = new URLSearchParams({
      page_size: String(pageSize),
      page: String(page),
    })
    if (search) {
      params.set('search', search)
    }
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/fetch-lines/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/create/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  createFromRequisition: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/create-from-requisition/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Remaining-issuable lines of a GRN.
   *
   * `remaining_issuable` is already clamped server-side to live available stock, and each
   * blocked line carries an `unavailable_reason` so the UI can say why rather than just
   * disabling the row.
   */
  issuableGrnLines: async (grnId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/issuable-grn-lines/?grn=${grnId}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  createFromGrn: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/create-from-grn/`,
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
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  deleteIssue: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  addLine: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/lines/add/`,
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
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/lines/${lineId}/update/`,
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
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/lines/${lineId}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  submitApproval: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/submit-approval/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({}),
      }
    )
    return handleApiError(response)
  },

  reverse: async (id, reason) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/reverse/`,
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
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${id}/get-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/get-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineHistory: async (linePk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/${linePk}/get-line-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/issue/material-issue/get-line-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
