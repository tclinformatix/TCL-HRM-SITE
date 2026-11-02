import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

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
        const message = error.error || error.detail || error.message || 'API request failed';
        const err = new Error(message);
        err.status = response.status;
        throw err;
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

export const attendanceSettingsApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_attendance/attendance-settings/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getCompanySettings: async (companyId) => {
        if (!companyId) return null;
        const url = `${API_BASE_URL}/api/service_attendance/attendance-settings/get-attendance-settings/?company_id=${companyId}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-settings/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-settings/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-settings/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id) => {
        if (!id) return null;
        const url = `${API_BASE_URL}/api/service_attendance/attendance-settings/${id}/history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-settings/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

// A location's own punch window, replacing the company's when present.
export const locationAttendanceSettingsApi = {
    // Every location of the company, each with its override or null.
    list: async (companyId) => {
        if (!companyId) return [];
        const url = `${API_BASE_URL}/api/service_attendance/attendance-location-settings/list/?company_id=${companyId}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-location-settings/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-location-settings/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/service_attendance/attendance-location-settings/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};
