import { getDownloadFilename } from '@/utils/downloadBlob'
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

export const purchaseOrderApi = {
  pdfPreviewSource: 'purchase-order',

  /**
   * Fetch utilities for dropdowns and filters
   * Supports: company_id, po_creation_type, raised_for_po_id
   */
  getUtils: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const companyId = params.companyId || params.company_id
    const poCreationType = params.poCreationType || params.po_creation_type
    const raisedForPoId = params.raisedForPoId || params.raised_for_po_id
    const requisitionPk = params.requisitionPk || params.requisition_pk || params.requisitionId || params.requisition_id

    if (companyId) queryParams.set('company_id', companyId)
    if (poCreationType) queryParams.set('po_creation_type', poCreationType)
    if (raisedForPoId) queryParams.set('raised_for_po_id', raisedForPoId)
    if (requisitionPk) queryParams.set('requisition_pk', requisitionPk)

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/po/utils/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch requisitions dynamically based on company_id and search term
   */
  getRequisitionList: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const companyId = params.companyId || params.company_id
    const search = params.search
    const poCreationType = params.poCreationType || params.po_creation_type

    if (companyId) queryParams.set('company_id', companyId)
    if (search) queryParams.set('search', search)
    if (poCreationType) queryParams.set('po_creation_type', poCreationType)

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/po-requisition-list/utils/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch list of purchase orders with optional filters and pagination
   */
  list: async (companyId, pageSize = 10, page = 1, filters = {}) => {
    const params = new URLSearchParams({
      company_id: companyId,
      page_size: String(pageSize),
      page: String(page),
    })

    Object.entries(filters || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      
      // Map camelCase to snake_case if necessary
      let queryKey = key
      if (key === 'dateFrom') queryKey = 'date_from'
      else if (key === 'dateTo') queryKey = 'date_to'
      else if (key === 'raisedForPo') queryKey = 'raised_for_po'
      
      params.set(queryKey, String(value))
    })

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch details of a specific purchase order by ID
   */
  getDetails: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Material issues that consumed stock received against this PO.
   *
   * Served by the purchase-order module itself and gated by `purchase-order:view`, so a
   * user who can see this PO does not also need `material-issue` permissions.
   */
  getMaterialIssues: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/material-issues/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Stock transfers that moved stock received against this PO to another warehouse.
   *
   * The other half of "where did this PO's material go" — gated by `purchase-order:view`
   * like getMaterialIssues, so no `stock-transfer` permissions are needed.
   */
  getStockTransfers: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/stock-transfers/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Create a new purchase order
   */
  create: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/create/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Update fields of a specific purchase order by ID (PATCH)
   */
  update: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  /**
   * Submit a purchase order
   */
  submit: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/submit/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Cancel a purchase order
   */
  cancel: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/cancel/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Export a purchase order as PDF.
   * Returns a blob — DetailsActionsRenderer detects `exportPdf` by name and, with
   * `exportPdfInNewTab`, opens it in a tab rather than downloading it.
   */
  exportPdf: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/reports/purchase-order-export/pdf/?purchase_order_id=${id}`,
      {
        headers: {
          Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
        },
      }
    )
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || error.detail || 'Failed to export purchase order to PDF.')
    }
    return {
      blob: await response.blob(),
      filename: getDownloadFilename(response),
    }
  },

  /**
   * Export a purchase order as a formula-driven Excel workbook.
   */
  exportExcel: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/reports/purchase-order-export/excel/?purchase_order_id=${id}`,
      {
        headers: {
          Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
        },
      }
    )
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.error || error.detail || 'Failed to export purchase order to Excel.')
    }
    return response.blob()
  },

  /**
   * Planned BOQ rate vs actual purchase rate, per line item.
   */
  getBudgetComparison: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/budget-comparison/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Committed purchase prices for one item across suppliers, plus a trend series.
   */
  getItemPriceHistory: async (params = {}) => {
    const queryParams = new URLSearchParams()
    const itemId = params.itemId || params.item_id
    const excludePoId = params.excludePoId || params.exclude_po_id
    const limit = params.limit

    if (itemId) queryParams.set('item_id', itemId)
    if (excludePoId) queryParams.set('exclude_po_id', excludePoId)
    if (limit) queryParams.set('limit', String(limit))

    const response = await fetch(
      `${API_BASE_URL}/api/procurement/utils/item/price-history/?${queryParams.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Related GRNs / Vendor Bills (+ their vouchers) and payment progress for this PO.
   */
  getAccountingSummary: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/accounting-summary/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Everything needed to settle an employee-paid purchase: per-shop figures,
   * the receipt vouchers, the payments made, and the buyer's running balance.
   */
  getEmployeeSettlement: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/employee-settlement/`,
      { headers: getHeaders() }
    )
    return handleApiError(response)
  },

  /** Add one shop's bill (challan / cash memo) to a DRAFT employee purchase. */
  addShopBill: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/shop-bills/add/`,
      { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }
    )
    return handleApiError(response)
  },

  updateShopBill: async (id, shopBillId, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/shop-bills/${shopBillId}/update/`,
      { method: 'PATCH', headers: getHeaders(), body: JSON.stringify(data) }
    )
    return handleApiError(response)
  },

  deleteShopBill: async (id, shopBillId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/shop-bills/${shopBillId}/delete/`,
      { method: 'DELETE', headers: getHeaders() }
    )
    return handleApiError(response)
  },

  /**
   * Add (or reuse) a local shop straight from the purchase form. Gated on
   * purchase-order create, so the buyer needs no vendor permission.
   */
  quickCreateLocalShop: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/vendor-management/vendors/quick-create-local-shop/`,
      { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }
    )
    return handleApiError(response)
  },

  /**
   * Fetch audit history for a specific purchase order
   */
  getPoHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/get-po-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch audit model history for all purchase orders
   */
  getPoModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/get-po-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Fetch status history / status transaction log for a specific purchase order
   */
  getStatusHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/purchase-orders/${id}/status-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  /**
   * Line Item APIs
   */
  createLineItem: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/line-items/create/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  bulkCreateLineItems: async (data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/line-items/bulk-create/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  fetchLineItems: async (purchaseOrderId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/line-items/fetch/?purchase_order=${purchaseOrderId}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  updateLineItem: async (id, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/line-items/${id}/update/`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  deleteLineItem: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/line-items/${id}/delete/`,
      {
        method: 'DELETE',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineItemHistory: async (id) => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/line-items/${id}/get-po-line-item-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineItemModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/procurement/purchase-order/line-items/get-po-line-item-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
