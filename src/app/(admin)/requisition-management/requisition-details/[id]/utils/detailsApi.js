import { getDownloadFilename } from '@/utils/downloadBlob'
import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE = ERP_BASE_URL

const getHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

const handleResponse = async (res) => {
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(body.error || body.detail || 'API request failed')
  }
  return res.json()
}



const getExportFile = async (response) => ({
  blob: await response.blob(),
  filename: getDownloadFilename(response),
})

export const detailsApi = {
  pdfPreviewSource: 'requisition',

  // ─── Signatory quantity adjustments ───────────────────────────────────────
  /** lines: [{ line_id, quantity }] — a signatory lowering quantities during approval. */
  adjustLineQuantities: (id, { lines, reason }) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/adjust-line-quantities/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ lines, reason }),
    }).then(handleResponse),

  getQuantityAdjustments: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/quantity-adjustments/`, {
      headers: getHeaders(),
    }).then(handleResponse),

  // ─── Requisition ──────────────────────────────────────────────────────────
  getRequisition: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/get-requisition/`, {
      headers: getHeaders(),
    }).then(handleResponse),

  // Material issues raised to fulfil this requisition, plus per-line fulfilment.
  // Served by the requisition module and gated by `requisition-list:view`, so a
  // requisition viewer does not also need `material-issue` permissions.
  getMaterialIssues: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/material-issues/`, {
      headers: getHeaders(),
    }).then(handleResponse),

  // Stock transfers delivering against this requisition (gated by requisition-list:view).
  getStockTransfers: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/stock-transfers/`, {
      headers: getHeaders(),
    }).then(handleResponse),

  // Purchase orders raised against this requisition, resolved through the PO lines'
  // tagged_requisition_line. Served by the requisition module and gated by
  // `requisition-list:view`, so no `purchase-order` grants are required.
  getPurchaseOrders: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/purchase-orders/`, {
      headers: getHeaders(),
    }).then(handleResponse),

  updateRequisition: (id, data) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/update-requisition/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    }).then(handleResponse),

  submitRequisition: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/submit-requisition/`, {
      method: 'POST',
      headers: getHeaders(),
    }).then(handleResponse),

  reopenRequisition: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/reopen-requisition/`, {
      method: 'POST',
      headers: getHeaders(),
    }).then(handleResponse),

  deleteRequisition: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/delete-requisition/`, {
      method: 'DELETE',
      headers: getHeaders(),
    }).then(handleResponse),

  refreshBudgetSnapshot: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/refresh-budget-snapshot/`, {
      method: 'POST',
      headers: getHeaders(),
    }).then(handleResponse),

  getHistory: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/get-history/`, {
      headers: getHeaders(),
    }).then(handleResponse),

  exportPdf: async (requisitionId) => {
    const response = await fetch(`${API_BASE}/api/requisition-management/requisitions-export/pdf/?requisition_id=${requisitionId}`, {
      headers: {
        Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
      },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export PDF' }))
      throw new Error(error.error || error.detail || 'Failed to export PDF')
    }
    return getExportFile(response)
  },

  exportExcel: async (requisitionId) => {
    const response = await fetch(`${API_BASE}/api/requisition-management/requisitions-export/excel/?requisition_id=${requisitionId}`, {
      headers: {
        Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
      },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export Excel' }))
      throw new Error(error.error || error.detail || 'Failed to export Excel')
    }
    return getExportFile(response)
  },

  // ─── Item Requisition History ─────────────────────────────────────────────
  /** Aggregated totals + filter facets for the item history view. */
  fetchItemHistorySummary: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v != null && v !== '') qs.set(k, String(v))
    })
    return fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/item-history-summary/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
  },

  _historyExportUrl: (kind, params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v != null && v !== '') qs.set(k, String(v))
    })
    return `${API_BASE}/api/requisition-management/item-requisition-history-export/${kind}/?${qs}`
  },

  /** PDF blob for the item history report (served inline — caller opens it in a new tab). */
  exportItemHistoryPdf: async (params = {}) => {
    const response = await fetch(detailsApi._historyExportUrl('pdf', params), {
      headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export PDF' }))
      throw new Error(error.error || error.detail || 'Failed to export PDF')
    }
    return response.blob()
  },

  /** Excel blob for the item history report (caller triggers a download). */
  exportItemHistoryExcel: async (params = {}) => {
    const response = await fetch(detailsApi._historyExportUrl('excel', params), {
      headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` },
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to export Excel' }))
      throw new Error(error.error || error.detail || 'Failed to export Excel')
    }
    return response.blob()
  },

  // ─── Line Items ───────────────────────────────────────────────────────────
  getLineItems: async (requisitionId) => {
    const data = await fetch(`${API_BASE}/api/requisition-management/line-items/by-requisition/${requisitionId}/`, { headers: getHeaders() }).then(
      handleResponse,
    )
    // Backend returns { line_items: [...], total_amount, requisition_id, ... }
    const items = Array.isArray(data) ? data : (data.line_items ?? data.results ?? [])
    const total = data.total_amount ?? null
    return { items, total }
  },

  createLineItem: (data) =>
    fetch(`${API_BASE}/api/requisition-management/line-items/create-line-item/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    }).then(handleResponse),

  updateLineItem: (id, data) =>
    fetch(`${API_BASE}/api/requisition-management/line-items/${id}/update-line-item/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    }).then(handleResponse),

  deleteLineItem: (id) =>
    fetch(`${API_BASE}/api/requisition-management/line-items/${id}/delete-line-item/`, {
      method: 'DELETE',
      headers: getHeaders(),
    }).then(handleResponse),

  /** Audit history for a single line item. */
  getLineItemHistory: (lineItemId) =>
    fetch(`${API_BASE}/api/requisition-management/line-items/${lineItemId}/get-line-item-history/`, { headers: getHeaders() }).then(handleResponse),

  // ─── Lookup / Utility ─────────────────────────────────────────────────────
  /** Items available for line-item creation (optionally budget-scoped by project_work). */
  getAvailableItems: (projectWorkId = null) => {
    const qs = projectWorkId ? `?project_work=${projectWorkId}` : ''
    return fetch(`${API_BASE}/api/requisition-management/line-items/available-items/${qs}`, {
      headers: getHeaders(),
    }).then(handleResponse)
  },
  /** Fetch company, status/priority and optional projects/employees using company_id. */
  getManagementUtils: async (companyId = null, requisitionId = null, projectCode = null) => {
    let url = `${API_BASE}/api/requisition-management/requisition-management-utils/informations/utils/`
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    if (requisitionId) {
      params.set('requisition_id', requisitionId)
    }
    if (projectCode) {
      params.set('project_code', projectCode)
    }
    const query = params.toString()
    if (query) {
      url += `?${query}`
    }
    return fetch(url, { headers: getHeaders() }).then(handleResponse)
  },

  /** BOQ headers for a given project work ID. */
  getBoqHeaders: async (projectWorkId = null, companyId = null) => {
    if (!projectWorkId) return []
    const params = new URLSearchParams({ project_work_id: projectWorkId })
    if (companyId) params.set('company_id', companyId)
    const qs = params.toString()
    const data = await fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/boq-headers/?${qs}`, {
      headers: getHeaders(),
    }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /** BOQ header line items for a given BOQ header ID. */
  getBoqLineItems: async (boqHeaderId = null, companyId = null) => {
    if (!boqHeaderId) return []
    const params = new URLSearchParams({ boq_header_id: boqHeaderId })
    if (companyId) params.set('company_id', companyId)
    const qs = params.toString()
    const data = await fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/boq-header-line-items/?${qs}`, {
      headers: getHeaders(),
    }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /** Header type lookup for requisition line summary. */
  getLineHeaderTypes: async () => {
    return fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/lines/informations/utils/`, {
      headers: getHeaders(),
    }).then(handleResponse)
  },

  /** Add multiple requisition lines to today's summary. */
  addMultipleToToday: async (payload) => {
    return fetch(`${API_BASE}/api/requisition-management/line-items/add-multiple-to-today/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    }).then(handleResponse)
  },

  /**
   * Items for a given requisition_item_type, optionally scoped to a project
   * and a specific BOQ header line item.
   */
  getItemsByType: async (itemType, projectCode = null, boqHeaderLineItemId = null, companyId = null) => {
    const params = new URLSearchParams({ item_type: itemType })
    if (projectCode) params.set('project_code', projectCode)
    if (boqHeaderLineItemId) params.set('boq_header_line_item', boqHeaderLineItemId)
    if (companyId) params.set('company_id', companyId)
    const qs = params.toString()
    const data = await fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/items-by-type/?${qs}`, {
      headers: getHeaders(),
    }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },
}
