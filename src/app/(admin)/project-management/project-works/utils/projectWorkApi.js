import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const API_BASE_URL = ERP_BASE_URL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        console.error(error);
        const message = error.error || error.detail || 'API request failed';
        const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/);
        throw new Error(nonFieldMatch ? nonFieldMatch[1] : message);
    }
    return response.json();
};

export const projectWorkApi = {
    /**
     * Fetch utils (status options, companies, projects, project works).
     * @param {Object} [params]
     * @param {string} [params.companyId]   - Filters projects by company; required for projects list
     * @param {string} [params.projectCode] - Filters project_works; requires companyId
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    // Map camelCase fields to snake_case query params for backward compatibility
                    const k = key === 'companyId' ? 'company_id' : (key === 'projectCode' ? 'project_code' : key);
                    queryParams.append(k, value);
                }
            });
        }
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },


    /**
     * Fetch all project works with optional filters.
     * @param {Object} params
     * @param {string}  params.companyId   - (Required) Company UUID
     * @param {string} [params.projectCode] - Filter by project code
     * @param {string} [params.status]      - Filter by status: pending | planned | in_progress | paused | delayed | cancelled | completed | closed
     * @param {string} [params.parentWork]  - Filter by parent work ID
     * @param {string} [params.search]      - Search by name or other fields
     * @param {number} [params.page]        - Page number for pagination
     */
    getAll: async (params = {}) => {
        const queryParams = new URLSearchParams();

        if (params.companyId)    queryParams.append('company_id',  params.companyId);
        if (params.projectCode)  queryParams.append('project',     params.projectCode);
        if (params.status)       queryParams.append('status',      params.status);
        if (params.parentWork)   queryParams.append('parent_work', params.parentWork);
        if (params.search)       queryParams.append('search',      params.search);
        if (params.page)         queryParams.append('page',        params.page);
        if (params.pageSize)     queryParams.append('page_size',   params.pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/fetch-project-works/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch a single project work by its ID.
     * @param {string} workId - The project work ID
     */
    getById: async (workId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/get-project-work/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new project work.
     * @param {Object} data
     * @param {string} data.project          - Project code (e.g. "SAM-494")
     * @param {string} data.project_work_name - Name of the work item
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/create-project-work/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Partially update a project work (PATCH — send only changed fields).
     * @param {string} workId - The project work ID
     * @param {Object} data   - Fields to update
     */
    update: async (workId, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/update-project-work/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Change the status of a project work.
     * @param {string} workId - The project work ID
     * @param {string} status - New status: pending | planned | in_progress | paused | delayed | cancelled | completed | closed
     */
    updateStatus: async (workId, status) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/change-status/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ status }),
            }
        );
        return handleApiError(response);
    },

    /**
     * Permanently delete a project work.
     * @param {string} workId - The project work ID
     */
    delete: async (workId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/delete-project-work/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit history.
     * - If workId is provided  → returns history for that specific work record.
     * - If workId is omitted   → returns the full model-level history for all works.
     * @param {string|null} [workId]
     */
    getHistory: async (workId = null) => {
        const url = workId
            ? `${API_BASE_URL}/api/project-management/project-works/${workId}/get-project-works-history/`
            : `${API_BASE_URL}/api/project-management/project-works/get-project-works-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const projectWorkBulkApi = createBulkApi('/api/project-management/project-works/bulk');
