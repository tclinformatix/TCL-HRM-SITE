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

export const workTypeApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.append(key, value);
                }
            });
        }
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/project-management/work-types/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    get: async (companyId, page = 1, pageSize = 10, search = '', projectCode = '') => {
        let paramsObj = {};
        if (typeof companyId === 'object' && companyId !== null) {
            paramsObj = companyId;
        } else {
            paramsObj = {
                company_id: companyId,
                page,
                page_size: pageSize,
                search,
                project_code: projectCode,
            };
        }

        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const k = key === 'companyId' ? 'company_id' : (key === 'pageSize' ? 'page_size' : (key === 'projectCode' ? 'project_code' : key));
                queryParams.append(k, value);
            }
        });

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

    getStats: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                queryParams.append(key, value);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/work-types/get-work-type-statistics/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export const workTypeBulkApi = createBulkApi('/api/project-management/work-types/bulk');
