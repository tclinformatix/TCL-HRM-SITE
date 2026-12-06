import { http, erpHttp, normalizeParams } from '@/utils/httpClient';

const APPROVAL_BASE = '/api/system-manager/signatory-layer-approval';

export const signatoryApprovalApi = {
  taskTypes: { journalentry: 36, boqbudgetingheader: 61, boqbudgetingversion: 63 },

  /**
   * Get content list by model name dynamically
   * @param {string} modelName
   */
  getContentType: (modelName) =>
    erpHttp.get('/api/system-manager/signatory-utils/content-list/', {
      params: normalizeParams({ model_name: modelName }),
    }),

  /**
   * Fetch all pending approvals for the current employee by content type
   * @param {number} taskContentTypeId - The content type ID (e.g., 36 for journalentry)
   */
  getEmployeeApprovals: (taskContentTypeId, params = {}) =>
    erpHttp.get(`${APPROVAL_BASE}/fetch-employee-approvals/`, {
      params: normalizeParams({
        task_content_type_id: taskContentTypeId,
        status: params.status,
      }),
    }),

  /**
   * Get full approval detail by approval record ID
   * @param {number} id - Approval record ID
   */
  getApprovalDetail: (id) =>
    erpHttp.get(`${APPROVAL_BASE}/${id}/get-approval-detail/`),

  /**
   * Get overall task approval status (layers progress, counts)
   * @param {number} taskContentTypeId
   * @param {string} taskObjectId - UUID of the target record
   */
  getTaskStatus: (taskContentTypeId, taskObjectId) =>
    erpHttp.get(`${APPROVAL_BASE}/get-task-status/`, {
      params: {
        task_content_type_id: taskContentTypeId,
        task_object_id: taskObjectId,
      },
    }),

  /**
   * Approve a specific approval record
   * @param {number} id - Approval record ID
   */
  approve: (id, comments = '', isHrm = false) =>
    isHrm
      ? http.post(`/api/signatory/${id}/approve/`, { comments })
      : erpHttp.post(`${APPROVAL_BASE}/${id}/approve/`, { comments }),

  /**
   * Reject a specific approval record
   * @param {number} id - Approval record ID
   */
  reject: (id, comments = '', isHrm = false) =>
    isHrm
      ? http.post(`/api/signatory/${id}/reject/`, { comments })
      : erpHttp.post(`${APPROVAL_BASE}/${id}/reject/`, { comments }),

  /**
   * Override-approve an entire task, bypassing remaining layers
   */
  overrideApprove: (taskContentTypeId, taskObjectId, comments = '', isHrm = false, taskType = '') => {
    const payload = {
      task_content_type_id: String(taskContentTypeId),
      task_object_id: String(taskObjectId),
      comments,
      ...(isHrm && taskType ? { task_type: taskType } : {}),
    };
    return isHrm
      ? http.post('/api/signatory/override-approve/', payload)
      : erpHttp.post(`${APPROVAL_BASE}/override-approve/`, payload);
  },

  /**
   * Override-reject an entire task, bypassing remaining layers
   */
  overrideReject: (taskContentTypeId, taskObjectId, comments = '', isHrm = false, taskType = '') => {
    const payload = {
      task_content_type_id: String(taskContentTypeId),
      task_object_id: String(taskObjectId),
      comments,
      ...(isHrm && taskType ? { task_type: taskType } : {}),
    };
    return isHrm
      ? http.post('/api/signatory/override-reject/', payload)
      : erpHttp.post(`${APPROVAL_BASE}/override-reject/`, payload);
  },

  /**
   * Check whether the current user can act on a specific approval record
   * @param {number} id - Approval record ID
   */
  canAction: (id) =>
    erpHttp.get(`${APPROVAL_BASE}/${id}/can-action/`),

  /**
   * Check whether the current user can override a task's approval
   */
  canOverride: (actionId, taskContentTypeId, taskObjectId) =>
    erpHttp.get(`${APPROVAL_BASE}/${actionId}/can-override/`, {
      params: {
        task_content_type_id: taskContentTypeId,
        task_object_id: taskObjectId,
      },
    }),

  getHistory: (actionId = null) => {
    const path = actionId
      ? `${APPROVAL_BASE}/${actionId}/get-approval-history/`
      : `${APPROVAL_BASE}/get-approval-model-history/`;
    return erpHttp.get(path);
  },
};
