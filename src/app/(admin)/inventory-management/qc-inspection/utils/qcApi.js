import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { createBulkApi } from '@/components/bulk/bulkUploadApi'
import { secureTokenManager } from '@/utils/secureTokenManager'

const API_BASE_URL = ERP_BASE_URL

export const qcBulkApi = createBulkApi('/api/inventory-management/quality-control/qc/bulk')

//: The one QC file shape — results against receipt lines awaiting inspection.
export const QC_BULK_SPEC = 'qc-results'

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

export const qcApi = {
  getUtils: async (companyId = '') => {
    const params = new URLSearchParams()
    if (companyId) {
      params.set('company_id', companyId)
    }
    const query = params.toString()
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/utils/${query ? `?${query}` : ''}`,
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
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/fetch/?${params.toString()}`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  create: async (grnId) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/create-from-grn/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ grn_id: grnId }),
      }
    )
    return handleApiError(response)
  },

  getDetails: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/detail/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  recordResult: async (pk, data) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/record-result/`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      }
    )
    return handleApiError(response)
  },

  submitApproval: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/submit-approval/`,
      {
        method: 'POST',
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getHistory: async (pk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${pk}/get-qc-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/get-qc-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineHistory: async (linePk) => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/${linePk}/get-line-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },

  getLineModelHistory: async () => {
    const response = await fetch(
      `${API_BASE_URL}/api/inventory-management/quality-control/qc/get-line-model-history/`,
      {
        headers: getHeaders(),
      }
    )
    return handleApiError(response)
  },
}
