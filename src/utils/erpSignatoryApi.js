import { ERP_BASE_URL } from '@/components/BaseURL';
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

// ==================== Signatory Engine ====================

export const signatoryEngineApi = {
    getData: async (companyId, id = null, page_size = 20, page = 1, search = undefined, content_type = undefined) => {
        if (id) {
            const url = `${API_BASE_URL}/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine/?company_id=${companyId}`;
            const response = await fetch(url, {
                headers: getHeaders(),
            });
            return handleApiError(response);
        } else {
            const params = new URLSearchParams({
                company_id: companyId,
                page_size: String(page_size),
                page: String(page),
            });
            if (search) params.append('search', search);
            if (content_type) params.append('task_content_type', String(content_type));
            const url = `${API_BASE_URL}/api/system-manager/signatory-engine/fetch-erp-signatory-engine/?${params.toString()}`;
            const response = await fetch(url, {
                headers: getHeaders(),
            });
            return handleApiError(response);
        }
    },

    /**
     * 
     * Modal / Record History 
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/system-manager/signatory-engine/${id}/get-erp-signatory-engine-history`
            : `${API_BASE_URL}/api/system-manager/signatory-engine/get-erp-signatory-engine-model-history/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * 
     * Get Utils
     */
    getUtils: async ()=> {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-utils/engine`,
            {headers: getHeaders(),}
        );
        return handleApiError(response);
    },

    /**
     * Create account
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-engine/create-erp-signatory-engine/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update account
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-engine/${id}/update-erp-signatory-engine/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete account
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-engine/${id}/delete-erp-signatory-engine/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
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
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/fetch-erp-signatory-layers/?engine_pk=${id}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * 
     * @param {*} id 
     * @returns 
     */
    getDetailsById: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * 
     * Modal / Record History 
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/system-manager/signatory-layer/${id}/get-erp-signatory-layer-history/`
            : `${API_BASE_URL}/api/system-manager/signatory-layer/get-erp-signatory-layer-model-history/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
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
    getUtils: async (company_id)=> {
        let url = `${API_BASE_URL}/api/system-manager/signatory-utils/signatory-layer/`;
        if( company_id ){
            url += `?company_id=${company_id}`;
        }
        const response = await fetch(url,
            {headers: getHeaders(),}
        );
        return handleApiError(response);
    },

    /**
     * Create account
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/create-erp-signatory-layer/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update account
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/update-erp-signatory-layer/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete account
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/system-manager/signatory-layer/${id}/delete-erp-signatory-layer/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
}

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
    approve: async (id, comments="") => {
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/approve/`,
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
    reject: async (id, comments="") => {
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/${id}/reject/`,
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
     */
    overrideApprove: async (taskContentTypeId, taskObjectId, comments="") => {
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/override-approve/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({
                    task_content_type_id: taskContentTypeId,
                    task_object_id: taskObjectId,
                    comments
                }),
            }
        );
        return handleApiError(response);
    },

    /**
     * Override-reject an entire task, bypassing remaining layers
     * @param {number} taskContentTypeId
     * @param {string} taskObjectId - UUID of the target record
     */
    overrideReject: async (taskContentTypeId, taskObjectId, comments="") => {
        const response = await fetch(
            `${API_BASE_URL}/api/system-manager/signatory-layer-approval/override-reject/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({
                    task_content_type_id: taskContentTypeId,
                    task_object_id: taskObjectId,
                    comments
                }),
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