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