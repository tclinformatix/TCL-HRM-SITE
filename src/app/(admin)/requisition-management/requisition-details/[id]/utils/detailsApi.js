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

  // ─── Line Items ───────────────────────────────────────────────────────────
  getLineItems: async (requisitionId) => {
    const data = await fetch(
      `${API_BASE}/api/requisition-management/line-items/by-requisition/${requisitionId}/`,
      { headers: getHeaders() },
    ).then(handleResponse)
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
    fetch(
      `${API_BASE}/api/requisition-management/line-items/${lineItemId}/get-line-item-history/`,
      { headers: getHeaders() },
    ).then(handleResponse),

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
    return fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/cost-centers/${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
  },

  /** Project works for a given project code (company-scoped). */
  getProjectWorks: async (projectCode = null) => {
    if (!projectCode) return []
    const qs = new URLSearchParams({ project: projectCode }).toString()
    const data = await fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/project-works/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /** All units of measure. */
  getUoms: async () => {
    const data = await fetch(
      `${API_BASE}/api/inventory-management/uom/fetch-uoms/`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },

  /**
   * Items for a given requisition_item_type, optionally scoped to a project.
   *
   * item_type  : RAW_MATERIAL | SERVICE | CONSUMABLE | OVERHEAD | EQUIPMENT
   * projectCode: required for RAW_MATERIAL / SERVICE / CONSUMABLE
   *
   * Returns items including boq_planned_quantity when item comes from BOQ.
   */
  getItemsByType: async (itemType, projectCode = null) => {
    const qs = new URLSearchParams({ item_type: itemType })
    if (projectCode) qs.set('project_code', projectCode)
    const data = await fetch(
      `${API_BASE}/api/requisition-management/requisition-management-utils/items-by-type/?${qs}`,
      { headers: getHeaders() },
    ).then(handleResponse)
    return Array.isArray(data) ? data : (data.results ?? [])
  },
}
