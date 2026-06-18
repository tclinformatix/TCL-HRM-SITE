import { ERP_BASE_URL } from '@/components/BaseURL'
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

export const detailsApi = {
  // ─── Requisition ──────────────────────────────────────────────────────────
  getRequisition: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/get-requisition/`, {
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

  deleteRequisition: (id) =>
    fetch(`${API_BASE}/api/requisition-management/requisitions/${id}/delete-requisition/`, {
      method: 'DELETE',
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
    return response.blob()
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

  /** All active warehouses (from/to store dropdowns). */
  getWarehouses: () =>
    fetch(`${API_BASE}/api/inventory-management/warehouses/fetch-warehouses/`, {
      headers: getHeaders(),
    }).then(handleResponse),

  /** Cost centers for a given project UUID. */
  getCostCenters: (projectId = null) => {
    const qs = projectId ? `?project=${projectId}` : ''
    return fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/cost-centers/${qs}`, { headers: getHeaders() }).then(
      handleResponse,
    )
  },

  /** Project works for a given project code (company-scoped). */
  getProjectWorks: async (projectCode = null) => {
    if (!projectCode) return []
    const qs = new URLSearchParams({ project: projectCode }).toString()
    const data = await fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/project-works/?${qs}`, {
      headers: getHeaders(),
    }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /** All units of measure. */
  getUoms: async () => {
    const data = await fetch(`${API_BASE}/api/inventory-management/uom/fetch-uoms/`, { headers: getHeaders() }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /** Requisition item type options. */
  getItemTypes: async () => {
    const data = await fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/requisition-item-types/`, {
      headers: getHeaders(),
    }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /** BOQ headers for a given project work ID. */
  getBoqHeaders: async (projectWorkId = null) => {
    if (!projectWorkId) return []
    const qs = new URLSearchParams({ project_work_id: projectWorkId }).toString()
    const data = await fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/boq-headers/?${qs}`, {
      headers: getHeaders(),
    }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /** BOQ header line items for a given BOQ header ID. */
  getBoqLineItems: async (boqHeaderId = null) => {
    if (!boqHeaderId) return []
    const qs = new URLSearchParams({ boq_header_id: boqHeaderId }).toString()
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
  getItemsByType: async (itemType, projectCode = null, boqHeaderLineItemId = null) => {
    const qs = new URLSearchParams({ item_type: itemType })
    if (projectCode) qs.set('project_code', projectCode)
    if (boqHeaderLineItemId) qs.set('boq_header_line_item', boqHeaderLineItemId)
    const data = await fetch(`${API_BASE}/api/requisition-management/requisition-management-utils/items-by-type/?${qs}`, {
      headers: getHeaders(),
    }).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },
}
