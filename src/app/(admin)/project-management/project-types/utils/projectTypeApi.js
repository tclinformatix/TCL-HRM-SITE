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

export const projectTypeApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    queryParams.append(key, val);
                }
            });
        }
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/project-management/project-management-utils/project-type/utils${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    get: async (compIdOrParams, page = 1, pageSize = 10, search = '') => {
        const queryParams = new URLSearchParams();

        if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
            const { companyId, page: p, pageSize: ps, filters, ...rest } = compIdOrParams;
            if (companyId) queryParams.append('company_id', companyId);
            if (p) queryParams.append('page', p);
            if (ps) queryParams.append('page_size', ps);

            // useFetchList spreads its filters into the params; other callers may nest them.
            Object.entries({ ...rest, ...filters }).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    queryParams.append(key, val);
                }
            });
        } else {
            if (compIdOrParams) queryParams.append('company_id', compIdOrParams);
            if (page) queryParams.append('page', page);
            if (pageSize) queryParams.append('page_size', pageSize);
            if (search) queryParams.append('search', search);
        }

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-types/fetch-project-types/?${queryParams.toString()}`,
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

export const projectTypeBulkApi = createBulkApi('/api/project-management/project-types/bulk');
