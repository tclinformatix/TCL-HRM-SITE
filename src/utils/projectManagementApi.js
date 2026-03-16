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

/******************** API Functions ********************/
export const projectTypeApi = {
    getUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-management-utils/project-type/utils`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    get: async (compId, page = 1) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-types/fetch-project-types/?company_id=${compId}&page=${page}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (typeId) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/${typeId}/get-project-type/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/create-project-type/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/${id}/update-project-type/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/${id}/delete-project-type/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/project-types/${id}/get-project-type-history/`
            : `${API_BASE_URL}/api/project-management/project-types/get-project-type-model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const projectApi = {

    getUtils: async (params = {}) => {

        const queryParams = new URLSearchParams();

        if(params.companyId)   queryParams.append('company_id', params.companyId);
        if(params.location_id) queryParams.append('location_id', params.location_id);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/project/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`, {
                headers: getHeaders()
            });
        return handleApiError(response);
    },

    get: async (params = {}) => {
        
        const queryParams = new URLSearchParams();
        
        if(params.companyId)   queryParams.append('company_id',   params.companyId);
        if(params.projectType) queryParams.append('project_type', params.projectType);
        if(params.location_id) queryParams.append('location',     params.location_id);
        if(params.manager_id)  queryParams.append('manager',      params.manager_id);
        if(params.search)      queryParams.append('search',       params.search);// Name, Code, Short Name
        if(params.page)        queryParams.append('page',         params.page);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/fetch-projects/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (projectCode) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/get-project/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/create-project/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    update: async (projectCode, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/update-project/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    delete: async (projectCode) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/delete-project/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (projectCode = null) => {
        const url = projectCode
            ? `${API_BASE_URL}/api/project-management/projects/${projectCode}/get-project-history/`
            : `${API_BASE_URL}/api/project-management/projects/get-project-model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getStatistics: async (projectCode) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/get-project-statistics/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export const projectWorkApi = {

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