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

export const materialIssueApi = {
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
