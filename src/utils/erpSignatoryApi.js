import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

/**
 * Get authorization headers
 */
const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

/**
 * Handle API errors
 */
const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        console.error(error);
        throw new Error(error.error || error.detail || 'API request failed');
    }
    return response.json();
};

export const signatoryApprovalApi = {
    taskTypes: {journalentry: 36, boqbudgetingheader: 61, boqbudgetingversion: 63}, 

    /**
     * Get content list by model name dynamically
     * @param {string} modelName
     */
    getContentType: async (modelName) => {
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-utils/content-list/?model_name=${modelName}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch all pending approvals for the current employee by content type
     * @param {number} taskContentTypeId - The content type ID (e.g., 36 for journalentry)
     */
    getEmployeeApprovals: async (taskContentTypeId, params={}) => {
        const queryParams = new URLSearchParams();
        if(params.status) queryParams.append('status', params.status);

        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/fetch-employee-approvals/?task_content_type_id=${taskContentTypeId}${queryParams.toString() ? `&${queryParams.toString()}` : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Get full approval detail by approval record ID
     * @param {number} id - Approval record ID
     */
    getApprovalDetail: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/get-approval-detail/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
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
        });
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/get-task-status/?${params}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Approve a specific approval record
     * @param {number} id - Approval record ID
     */
    approve: async (id, comments="", isHrm=false) => {
        const base = isHrm ? BaseURL : API_BASE_URL;
        const url = isHrm 
            ? `${base}/api/signatory/${id}/approve/`
            : `${base}/api/system-manager/signatory-layer-approval/${id}/approve/`;
        const response = await fetch(
            url,
            { 
                method: 'POST', 
                headers: getHeaders(),
                body: JSON.stringify({comments})
            }
        );
        return handleApiError(response);
    },

    /**
     * Reject a specific approval record
     * @param {number} id - Approval record ID
     */
    reject: async (id, comments="", isHrm=false) => {
        const base = isHrm ? BaseURL : API_BASE_URL;
        const url = isHrm 
            ? `${base}/api/signatory/${id}/reject/`
            : `${base}/api/system-manager/signatory-layer-approval/${id}/reject/`;
        const response = await fetch(
            url,
            { 
                method: 'POST', 
                headers: getHeaders(),
                body: JSON.stringify({comments})
            }
        );
        return handleApiError(response);
    },

    /**
     * Override-approve an entire task, bypassing remaining layers
     * @param {number} taskContentTypeId
     * @param {string} taskObjectId - UUID of the target record
     * @param {string} comments
     * @param {boolean} isHrm
     * @param {string} taskType
     */
    overrideApprove: async (taskContentTypeId, taskObjectId, comments="", isHrm=false, taskType="") => {
        const base = isHrm ? BaseURL : API_BASE_URL;
        const url = isHrm 
            ? `${base}/api/signatory/override-approve/`
            : `${base}/api/system-manager/signatory-layer-approval/override-approve/`;
        
        const payload = {
            task_content_type_id: String(taskContentTypeId),
            task_object_id: String(taskObjectId),
            comments
        };
        if (isHrm && taskType) {
            payload.task_type = taskType;
        }

        const response = await fetch(
            url,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Override-reject an entire task, bypassing remaining layers
     * @param {number} taskContentTypeId
     * @param {string} taskObjectId - UUID of the target record
     * @param {string} comments
     * @param {boolean} isHrm
     * @param {string} taskType
     */
    overrideReject: async (taskContentTypeId, taskObjectId, comments="", isHrm=false, taskType="") => {
        const base = isHrm ? BaseURL : API_BASE_URL;
        const url = isHrm 
            ? `${base}/api/signatory/override-reject/`
            : `${base}/api/system-manager/signatory-layer-approval/override-reject/`;
        
        const payload = {
            task_content_type_id: String(taskContentTypeId),
            task_object_id: String(taskObjectId),
            comments
        };
        if (isHrm && taskType) {
            payload.task_type = taskType;
        }

        const response = await fetch(
            url,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    /**
     * Check whether the current user can act on a specific approval record
     * @param {number} id - Approval record ID
     */
    canAction: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/can-action/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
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
        });
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/${actionId}/can-override/?${params}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getHistory: async (actionId=null) => {
        const url = actionId
            ? `${API_BASE_URL}/api/system-manager/signatory-layer-approval/${actionId}/get-approval-history/`
            : `${API_BASE_URL}/api/system-manager/signatory-layer-approval/get-approval-model-history/`;
        
        const respo = await fetch(url,
            { headers: getHeaders() }
        );
        return handleApiError(respo);
    }
};