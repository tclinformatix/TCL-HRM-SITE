import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const message = error.error || error.detail || 'API request failed';
        const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/);
        throw new Error(nonFieldMatch ? nonFieldMatch[1] : message);
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

export const projectApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/project/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`, {
                headers: getHeaders()
            });
        return handleApiError(response);
    },

    // On-demand, typo-tolerant employee search for the Manager picker
    // (company-scoped; backend caps and fuzzy-ranks the results).
    searchEmployees: async (companyId, search = '') => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (search)    queryParams.append('search', search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/project/employees/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },



    get: async ({ companyId, location_id, projectType, manager_id, search, page = 1, pageSize = 20 }) => {
        const queryParams = new URLSearchParams();
        if (companyId)    queryParams.append('company_id',  companyId);
        if (location_id)  queryParams.append('location_id', location_id);
        if (projectType)  queryParams.append('project_type', projectType);
        if (manager_id)   queryParams.append('manager_id',  manager_id);
        if (search)       queryParams.append('search',      search);
        if (page)         queryParams.append('page',        page);
        if (pageSize)     queryParams.append('page_size',   pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/fetch-projects/?${queryParams.toString()}`,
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
