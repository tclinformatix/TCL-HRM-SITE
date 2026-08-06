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
        throw new Error(message);
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

export const myRegularizationRequestApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/utils/${
            queryParams.toString() ? '?' + queryParams.toString() : ''
        }`;
        const response = await fetch(url, { headers: getHeaders() });
        const data = await handleApiError(response);
        if (data) {
            if (data.attendance_choices && !Array.isArray(data.attendance_choices)) {
                data.attendance_choices = Object.entries(data.attendance_choices).map(([val, name]) => ({
                    value: val,
                    label: name,
                }));
            }
            if (data.status && !Array.isArray(data.status)) {
                data.status = Object.entries(data.status).map(([val, name]) => ({
                    value: val,
                    label: name,
                }));
            }
        }
        return data;
    },

    get: async ({ companyId, page, pageSize, search, ...filters } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId) queryParams.append('company_id', companyId);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);
        if (search) queryParams.append('search', search);

        // Serialize additional active filters (requested_status, status, start_date, end_date, etc.)
        Object.entries(filters).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/fetch-all/${
            queryParams.toString() ? '?' + queryParams.toString() : ''
        }`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getDetail: async (id) => {
        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/${id}/details/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    submit: async (id) => {
        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/${id}/submit/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_attendance/my-regularization-request/${id}/history/`
            : `${API_BASE_URL}/api/service_attendance/my-regularization-request/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    fetchAttendance: async (companyId, date) => {
        if (!companyId || !date) {
            throw new Error('company_id and date are required to fetch attendance record');
        }
        const url = `${API_BASE_URL}/api/service_attendance/my-regularization-request/fetch-attendance/?company_id=${companyId}&date=${date}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};
