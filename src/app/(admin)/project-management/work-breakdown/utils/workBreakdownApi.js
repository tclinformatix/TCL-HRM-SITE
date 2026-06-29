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

export const workBreakdownApi = {
    getUtils: async (companyId = null) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);

        const url = `${API_BASE_URL}/api/project-management/work-breakdowns/utils/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    get: async (companyId, page = 1, pageSize = 10, search = '', workTypeId = '') => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);
        if (search) queryParams.append('search', search);
        if (workTypeId) queryParams.append('work_type_id', workTypeId);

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
};
