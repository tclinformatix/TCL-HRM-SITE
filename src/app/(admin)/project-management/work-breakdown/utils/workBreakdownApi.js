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

export const workBreakdownApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.append(key, value);
                }
            });
        } else if (params) {
            queryParams.append('company_id', params);
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    get: async (companyId, page = 1, pageSize = 10, search = '', workTypeId = '') => {
        let paramsObj = {};
        if (typeof companyId === 'object' && companyId !== null) {
            paramsObj = companyId;
        } else {
            paramsObj = {
                company_id: companyId,
                page,
                page_size: pageSize,
                search,
                work_type_id: workTypeId,
            };
        }

        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                let k = key;
                if (key === 'companyId') k = 'company_id';
                else if (key === 'pageSize') k = 'page_size';
                else if (key === 'workTypeId') k = 'work_type_id';
                queryParams.append(k, value);
                if (k === 'work_type_id' && !queryParams.has('work_type')) {
                    queryParams.append('work_type', value);
                }
            }
        });

        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/fetch-work-breakdowns/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getById: async (id) => {
        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/${id}/get-work-breakdown/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/create-work-breakdown/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/${id}/update-work-breakdown/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/${id}/delete-work-breakdown/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/work-breakdowns/${id}/get-work-breakdown-history/`
            : `${API_BASE_URL}/api/project-management/work-breakdowns/get-work-breakdown-model-history/`;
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

        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/get-work-breakdown-statistics/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const workBreakdownBulkApi = createBulkApi('/api/project-management/work-breakdowns/bulk');
