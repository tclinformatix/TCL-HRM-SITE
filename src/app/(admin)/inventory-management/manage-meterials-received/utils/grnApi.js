import { getDownloadFilename } from '@/utils/downloadBlob'
import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { createBulkApi } from '@/components/bulk/bulkUploadApi'

const API_BASE_URL = ERP_BASE_URL

/**
 * Bulk upload + bulk submit client for goods receipts.
 *
 * Two specs live behind this one prefix — `grn-po` and `grn-requisition` — because
 * the permission feature is the unit of access control and both sources share it.
 * The modal picks between them; bulk submit needs the key passed explicitly.
 */
export const grnBulkApi = createBulkApi('/api/inventory-management/receiving/grn/bulk')

/** Spec keys, so callers do not hard-code strings the backend owns. */
export const GRN_BULK_SPECS = {
  purchaseOrder: 'grn-po',
  requisition: 'grn-requisition',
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

const LOOKUP_BASE = `${API_BASE_URL}/api/inventory-management/receiving/grn/lookups`

/**
 * GRN picker lookups — searchable/paginated on the backend (see
 * `grn/views/lookup_views.py::GRNLookupUtils`), unlike `getUtils` below which returns
 * the full unordered PO/requisition list in one shot.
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

export const grnApi = {
  lookups: {
    purchaseOrders: (params, search, page) => lookup('purchase-orders', params, search, page),
    // Suppliers AND the local shops that appear on employee-paid purchases, since
    // such a receipt has no PO-level supplier to filter on.
    suppliers: (params, search, page) => lookup('suppliers', params, search, page),
    requisitions: (params, search, page) => lookup('requisitions', params, search, page),
  },

  /**
   * Opens the receipt through the Next `/api/pdf-preview` proxy rather than a blob
   * URL, so the new tab has a real URL and the viewer's Download button saves the
   * backend's filename (Goods-Receipt-Note-{grn_no}.pdf) instead of a UUID.
   * `DetailsActionsRenderer` picks this up when given `exportPdfInNewTab`.
   */
  pdfPreviewSource: 'goods-receipt-note',

  /**
   * Export a goods receipt note as a PDF receipt.
   *
   * Kept alongside `pdfPreviewSource` for callers that need the bytes themselves
   * (a direct download, or a preview opened outside DetailsActionsRenderer).
   */
  exportPdf: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn-export/pdf/?grn_id=${pk}`,
      {
        headers: {
          Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
        },
      }
    )
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(
        error.error || error.detail || 'Failed to export the materials received receipt to PDF.'
      )
    }
    return {
      blob: await response.blob(),
      filename: getDownloadFilename(response),
    }
  },

  getUtils: async (companyId = '', poId = '', { requisitionId = '', warehouseId = '' } = {}) => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    if (poId) {
      params.set('po_id', poId)
    }
    if (requisitionId) {
      params.set('requisition_id', requisitionId)
    }
    if (warehouseId) {
      params.set('warehouse_id', warehouseId)
    }
    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/utils/${query ? `?${query}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * The transport exchange rate a GRN gets for `currencyId` on `receiveDate` — derived on
   * the server from Accounting → FX Rates. Display only: saving derives it again.
   */
  getTransportRate: async (companyId, currencyId, receiveDate) => {
    const params = new URLSearchParams({ company_id: companyId, currency_id: currencyId })
    if (receiveDate) params.set('receive_date', receiveDate)
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/transport-rate/?${params.toString()}`,
      { headers: getHeaders() }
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
      `${API_BASE_URL}/api/inventory-management/receiving/grn/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/receiving/grn/create/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  createFromRequisition: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/create-from-requisition/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/receiving/grn/${pk}/detail/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  /**
   * Material issues that consumed stock received on this GRN.
   *
   * Served by the GRN module itself and gated by its own view permission, so viewing a
   * receipt's consumption does not require `material-issue` permissions.
   */
  getMaterialIssues: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/${pk}/material-issues/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/receiving/grn/${pk}/update/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/receiving/grn/${pk}/delete/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  updateLineItem: async (grnPk, linePk, data) => {
    const url = linePk
      ? `${API_BASE_URL}/api/inventory-management/receiving/grn/${grnPk}/lines/${linePk}/update/`
      : `${API_BASE_URL}/api/inventory-management/receiving/grn/${grnPk}/update/`
    const response = await fetch(url, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  deleteLineItem: async (grnPk, linePk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/${grnPk}/lines/${linePk}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  submitApproval: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/${pk}/submit-approval/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  reverse: async (pk, reversalReason) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/receiving/grn/${pk}/reverse/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ reversal_reason: reversalReason }),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/${pk}/get-grn-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/get-grn-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineHistory: async (linePk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/${linePk}/get-line-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/receiving/grn/get-line-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
