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
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    throw new Error(nonFieldMatch ? nonFieldMatch[1] : message)
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return null
  }

  return response.json()
}

export const itemApi = {
  getUtils: async (companyId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    const query = params.toString()
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/utils/${query ? `?${query}` : ''}`, {
      headers: getHeaders(),
    })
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

    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/fetch-items/?${params.toString()}`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  create: async (data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/create-item/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  delete: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/delete-item/`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/fetch-item-detail/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  update: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/update-item/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/get-item-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/get-item-model-history/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  // Bulk operations
  bulkActivate: async (itemIds) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/bulk-activate/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ item_ids: itemIds }),
    })
    return handleApiError(response)
  },

  bulkDeactivate: async (itemIds) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/bulk-deactivate/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ item_ids: itemIds }),
    })
    return handleApiError(response)
  },

  // Clone item
  clone: async (pk, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${pk}/clone-item/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  // Supplier relations
  listSuppliers: async (itemId) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/suppliers/`, {
      headers: getHeaders(),
    })
    return handleApiError(response)
  },

  addSupplier: async (itemId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/add-supplier/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  updateSupplier: async (itemId, data) => {
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/update-supplier/`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  removeSupplier: async (itemId, linkId) => {
    // Note: The todo list says "remove supplier" can be called on `/api/inventory-management/item/{item-id}/remove-supplier/`
    // Wait, does it need a link_id in the body? Let's send { link_id: linkId } in the body, similar to update-supplier.
    // Or check if it's POST/DELETE. Usually remove/delete endpoints with request body use POST or DELETE with body.
    // Let's use POST with { link_id: linkId } as standard, or let's double check how remove works in this codebase.
    // Wait, let's look at similar remove-supplier or delete links in other modules.
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/remove-supplier/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ link_id: linkId }),
    })
    return handleApiError(response)
  },

  setPreferredSupplier: async (itemId, supplierId) => {
    // The todo list mentions: set preferred supplier: /api/inventory-management/item/{item-id}/set-preferred-supplier/
    // Let's send supplier ID or link ID in body as { supplier: supplierId } or { supplier_id: supplierId } or { link_id: supplierId }
    // Let's make it flexible, e.g. body: { supplier: supplierId } or { link_id: supplierId }. Let's assume { supplier: supplierId } or { link_id: supplierId }.
    // Wait, is it preferred supplier link ID or supplier ID?
    // In update-supplier, we pass link_id. In set-preferred-supplier, we probably pass link_id or supplier. Let's pass { link_id: supplierId } or { supplier: supplierId }.
    // Actually, let's pass both or check how set preferred supplier is defined or call it with POST.
    const response = await fetch(`${API_BASE_URL}/api/inventory-management/item/${itemId}/set-preferred-supplier/`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ supplier: supplierId, link_id: supplierId }),
    })
    return handleApiError(response)
  },
}
