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

export const workTypeApi = {
    getUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/work-types/utils/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    get: async (companyId, page = 1, pageSize = 10, search = '') => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);
        if (search) queryParams.append('search', search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/work-types/fetch-work-types/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/work-types/${id}/get-work-type/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/work-types/create-work-type/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/work-types/${id}/update-work-type/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/work-types/${id}/delete-work-type/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/work-types/${id}/get-work-type-history/`
            : `${API_BASE_URL}/api/project-management/work-types/get-work-type-model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};
