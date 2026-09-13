import { secureTokenManager } from '@/utils/secureTokenManager';
import BASE_URL from '@/components/utils/BaseURL';

const API_BASE_URL = BASE_URL;
const ROOT = `${API_BASE_URL}/api/employee/employee-hierarchy`;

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
        let message = String(error.error || error.detail || 'API request failed');

        const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/);
        if (nonFieldMatch) return Promise.reject(new Error(nonFieldMatch[1]));

        // The server's validation messages are written to be read by a person
        // ("Farhan already has a reporting line at level 1, to ..."). DRF files a
        // serializer-level error under `non_field_errors`, and `flatten_error`
        // renders that key as a prefix -- which is the one part of the sentence
        // that means nothing to the reader.
        message = message.replace(/^non_field_errors:\s*/, '');

        throw new Error(message);
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

const toQueryString = (params = {}) => {
    const queryParams = new URLSearchParams();
    if (typeof params === 'object' && params !== null) {
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                // The shared list hooks speak camelCase; the API speaks snake_case.
                let k = key;
                if (key === 'companyId') k = 'company_id';
                else if (key === 'pageSize') k = 'page_size';
                else if (key === 'locationId') k = 'location_id';
                else if (key === 'departmentId') k = 'department_id';
                else if (key === 'designationId') k = 'designation_id';
                else if (key === 'employeeId') k = 'employee_id';
                else if (key === 'managerId') k = 'manager_id';
                queryParams.append(k, value);
            }
        });
    }
    return queryParams.toString();
};

export const hierarchyApi = {
    getUtils: async (params = {}) => {
        const query = toQueryString(params);
        const response = await fetch(`${ROOT}/utils/${query ? `?${query}` : ''}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    get: async (params = {}) => {
        const response = await fetch(`${ROOT}/fetch-all/?${toQueryString(params)}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(`${ROOT}/${id}/fetch/`, { headers: getHeaders() });
        return handleApiError(response);
    },

    getByEmployee: async (params = {}) => {
        const response = await fetch(`${ROOT}/fetch-by-employee/?${toQueryString(params)}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * The org graph. One endpoint for all three scopes -- pass `employee_id` for
     * an ego graph, `department_id` for a department slice, neither for the whole
     * company.
     */
    getGraph: async (params = {}) => {
        const response = await fetch(`${ROOT}/graph/?${toQueryString(params)}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getAnalytics: async (params = {}) => {
        const response = await fetch(`${ROOT}/analytics/?${toQueryString(params)}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getIntegrity: async (params = {}) => {
        const response = await fetch(`${ROOT}/integrity/?${toQueryString(params)}`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    create: async (payload) => {
        const response = await fetch(`${ROOT}/create/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleApiError(response);
    },

    update: async (id, payload) => {
        const response = await fetch(`${ROOT}/${id}/update/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(`${ROOT}/${id}/delete/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    deactivate: async (id) => {
        const response = await fetch(`${ROOT}/${id}/deactivate/`, {
            method: 'POST',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    bulkAssign: async (assignments) => {
        const response = await fetch(`${ROOT}/bulk-assign/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ assignments }),
        });
        return handleApiError(response);
    },

    reassignManager: async (payload) => {
        const response = await fetch(`${ROOT}/reassign-manager/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id ? `${ROOT}/${id}/history/` : `${ROOT}/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export default hierarchyApi;
