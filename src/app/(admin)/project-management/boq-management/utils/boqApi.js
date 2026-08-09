import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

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

export const boqApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();

        if (params.companyId)   queryParams.append('company_id',   params.companyId);
        if (params.projectCode) queryParams.append('project_code', params.projectCode);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/boq-header/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({ companyId, projectCode, projectWork, status, search, page = 1, pageSize = 10 }) => {
        const queryParams = new URLSearchParams();

        if (companyId)   queryParams.append('company_id',   companyId);
        if (projectCode) queryParams.append('project_code', projectCode);
        if (projectWork) queryParams.append('project_work_id', projectWork);
        if (status)      queryParams.append('status',       status);
        if (search)      queryParams.append('search',       search);
        if (page)        queryParams.append('page',         page);
        if (pageSize)    queryParams.append('page_size',    pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/fetch-boq-header/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/get-boq-header/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/create-boq-header/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/update-boq-header/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/delete-boq-header/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/get-boq-header-history/`
            : `${API_BASE_URL}/api/project-management/boq-management/boq-header/get-boq-header-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const boqHeaderBulkApi = createBulkApi('/api/project-management/boq-management/boq-header/bulk');
