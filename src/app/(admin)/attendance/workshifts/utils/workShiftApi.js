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

export const workShiftApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });
        const url = `${API_BASE_URL}/api/service_attendance/workshifts/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    get: async (companyId, page = 1, pageSize = 10, search = '', filters = {}) => {
        let paramsObj = {};
        if (typeof companyId === 'object' && companyId !== null) {
            paramsObj = companyId;
        } else {
            paramsObj = {
                company_id: companyId,
                page,
                page_size: pageSize,
                search,
                ...filters,
            };
        }

        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const k = key === 'companyId' ? 'company_id' : (key === 'pageSize' ? 'page_size' : key);
                queryParams.append(k, value);
            }
        });

        const url = `${API_BASE_URL}/api/service_attendance/workshifts/fetch-all/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getById: async (id) => {
        const url = `${API_BASE_URL}/api/service_attendance/workshifts/${id}/details/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    create: async (data) => {
        const url = `${API_BASE_URL}/api/service_attendance/workshifts/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/service_attendance/workshifts/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const url = `${API_BASE_URL}/api/service_attendance/workshifts/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/service_attendance/workshifts/${id}/history/`
            : `${API_BASE_URL}/api/service_attendance/workshifts/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    fetchEmployees: async (id, pageSize, pageNum, filters) => {
        let workShiftId = id;
        let page = pageNum || 1;
        let limit = pageSize || 10;
        let otherParams = filters || {};

        if (typeof id === 'object' && id !== null) {
            workShiftId = id.companyId || id.id || id.workShiftId;
            page = id.page ?? 1;
            limit = id.pageSize ?? id.page_size ?? 10;
            const { companyId: _c, id: _i, workShiftId: _w, page: _p, pageSize: _ps, page_size: _psz, ...rest } = id;
            otherParams = rest;
        }

        const queryParams = new URLSearchParams();
        queryParams.append('page', page);
        queryParams.append('page_size', limit);

        Object.entries(otherParams).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                queryParams.append(key, val);
            }
        });

        const url = `${API_BASE_URL}/api/service_attendance/workshifts/${workShiftId}/fetch-workshift-employees/?${queryParams.toString()}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};
