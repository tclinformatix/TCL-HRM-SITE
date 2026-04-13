import { ERP_BASE_URL } from '@/components/BaseURL'
import { erpRequest } from '@/store/erpRequest'

const API_BASE_URL = ERP_BASE_URL

const JSON_HEADERS = {
  'Content-Type': 'application/json',
}

const fetchWithCredentials = (url, options = {}) =>
  erpRequest({
    url,
    ...options,
  })

/**
 * Handle API errors
 */
const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    console.error(error)
    throw new Error(error.error || error.detail || 'API request failed')
  }
  return response.json()
}

// ==================== Signatory Engine ====================

export const signatoryEngineApi = {
  getData: async (companyId, id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine/?company_id=${companyId}`
      : `${API_BASE_URL}/api/system-manager/signatory-engine/fetch-erp-signatory-engine/?company_id=${companyId}`
    const response = await fetchWithCredentials(url, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   *
   * Modal / Record History
   */
  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine-history`
      : `${API_BASE_URL}/api/system-manager/signatory-engine/get-erp-signatory-engine-model-history/`
    const response = await fetchWithCredentials(url, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   *
   * Get Utils
   */
  getUtils: async () => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-utils/engine`, { headers: JSON_HEADERS })
    return handleApiError(response)
  },

  /**
   * Create account
   */
  create: async (data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-engine/create-erp-signatory-engine/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Update account
   */
  update: async (id, data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-engine/${id}/update-erp-signatory-engine/`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Delete account
   */
  delete: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-engine/${id}/delete-erp-signatory-engine/`, {
      method: 'DELETE',
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },
}

// ==================== Signatory Layers ====================

export const signatoryLayerApi = {
  /**
   * Get Layers by Engine Id
   * @param {*} id
   * @returns
   */
  getLayers: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer/fetch-erp-signatory-layers/?engine_pk=${id}`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   *
   * @param {*} id
   * @returns
   */
  getDetailsById: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer/`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   *
   * Modal / Record History
   */
  getHistory: async (id = null) => {
    const url = id
      ? `${API_BASE_URL}/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer-history/`
      : `${API_BASE_URL}/api/system-manager/signatory-layer/get-erp-signatory-layer-model-history/`
    const response = await fetchWithCredentials(url, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   *
   * Get Utils
   * With Company_id returns: {
   *      engine: []
   *      employees: []
   *      companies: []
   *  }
   *
   * Withour Company_id, returns: {
   *      companies: []
   * }
   */
  getUtils: async (company_id) => {
    let url = `${API_BASE_URL}/api/system-manager/signatory-utils/signatory-layer/`
    if (company_id) {
      url += `?company_id=${company_id}`
    }
    const response = await fetchWithCredentials(url, { headers: JSON_HEADERS })
    return handleApiError(response)
  },

  /**
   * Create account
   */
  create: async (data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer/create-erp-signatory-layer/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Update account
   */
  update: async (id, data) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/update-erp-signatory-layer/`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(data),
    })
    return handleApiError(response)
  },

  /**
   * Delete account
   */
  delete: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/delete-erp-signatory-layer/`, {
      method: 'DELETE',
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },
}

export const signatoryApprovalApi = {
  taskTypes: { journalentry: 36, boqbudgetingheader: 61, boqbudgetingversion: 63 },

  /**
   * Fetch all pending approvals for the current employee by content type
   * @param {number} taskContentTypeId - The content type ID (e.g., 36 for journalentry)
   */
  getEmployeeApprovals: async (taskContentTypeId, params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.status) queryParams.append('status', params.status)

    const response = await fetchWithCredentials(
      `${API_BASE_URL}/api/system-manager/signatory-layer-approval/fetch-employee-approvals/?task_content_type_id=${taskContentTypeId}${queryParams.toString() ? `&${queryParams.toString()}` : ''}`,
      { headers: JSON_HEADERS },
    )
    return handleApiError(response)
  },

  /**
   * Get full approval detail by approval record ID
   * @param {number} id - Approval record ID
   */
  getApprovalDetail: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/get-approval-detail/`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Get overall task approval status (layers progress, counts)
   * @param {number} taskContentTypeId
   * @param {string} taskObjectId - UUID of the target record
   */
  getTaskStatus: async (taskContentTypeId, taskObjectId) => {
    const params = new URLSearchParams({
      task_content_type_id: taskContentTypeId,
      task_object_id: taskObjectId,
    })
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/get-task-status/?${params}`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Approve a specific approval record
   * @param {number} id - Approval record ID
   */
  approve: async (id, comments = '') => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/approve/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ comments }),
    })
    return handleApiError(response)
  },

  /**
   * Reject a specific approval record
   * @param {number} id - Approval record ID
   */
  reject: async (id, comments = '') => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/reject/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ comments }),
    })
    return handleApiError(response)
  },

  /**
   * Override-approve an entire task, bypassing remaining layers
   * @param {number} taskContentTypeId
   * @param {string} taskObjectId - UUID of the target record
   */
  overrideApprove: async (taskContentTypeId, taskObjectId, comments = '') => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/override-approve/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        task_content_type_id: taskContentTypeId,
        task_object_id: taskObjectId,
        comments,
      }),
    })
    return handleApiError(response)
  },

  /**
   * Override-reject an entire task, bypassing remaining layers
   * @param {number} taskContentTypeId
   * @param {string} taskObjectId - UUID of the target record
   */
  overrideReject: async (taskContentTypeId, taskObjectId, comments = '') => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/override-reject/`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        task_content_type_id: taskContentTypeId,
        task_object_id: taskObjectId,
        comments,
      }),
    })
    return handleApiError(response)
  },

  /**
   * Check whether the current user can act on a specific approval record
   * @param {number} id - Approval record ID
   */
  canAction: async (id) => {
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/can-action/`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  /**
   * Check whether the current user can override a task's approval
   * @param {number} taskContentTypeId
   * @param {string} taskObjectId - UUID of the target record
   */
  canOverride: async (actionId, taskContentTypeId, taskObjectId) => {
    const params = new URLSearchParams({
      task_content_type_id: taskContentTypeId,
      task_object_id: taskObjectId,
    })
    const response = await fetchWithCredentials(`${API_BASE_URL}/api/system-manager/signatory-layer-approval/${actionId}/can-override/?${params}`, {
      headers: JSON_HEADERS,
    })
    return handleApiError(response)
  },

  getHistory: async (actionId = null) => {
    const url = actionId
      ? `${API_BASE_URL}/api/system-manager/signatory-layer-approval/${actionId}/get-approval-history/`
      : `${API_BASE_URL}/api/system-manager/signatory-layer-approval/get-approval-model-history/`

    const respo = await fetchWithCredentials(url, { headers: JSON_HEADERS })
    return handleApiError(respo)
  },
}
