import { secureTokenManager } from '@/utils/secureTokenManager';
import BASE_URL from '@/components/utils/BaseURL';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const API_BASE_URL = BASE_URL;

export const employeeBulkApi = createBulkApi('/api/employee/employee/bulk', BASE_URL);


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

export const employeeApi = {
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
        const url = `${API_BASE_URL}/api/employee/employee/employee-basic-utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    exportReport: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.append(key, value);
                }
            });
        }
        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/employee/employee/export-report/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return response;
    },

    get: async (params = {}) => {
        let paramsObj = {};
        if (typeof params === 'object' && params !== null) {
            paramsObj = params;
        }

        const queryParams = new URLSearchParams();
        Object.entries(paramsObj).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                let k = key;
                if (key === 'companyId') k = 'company_id';
                else if (key === 'pageSize') k = 'page_size';
                else if (key === 'locationId') k = 'location_id';
                else if (key === 'departmentId') k = 'department_id';
                else if (key === 'designationId') k = 'designation_id';
                queryParams.append(k, value);
            }
        });

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/fetch-employees/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        const data = await handleApiError(response);
        if (data && data.results) {
            data.results = data.results.map(item => ({
                ...item,
                id: item.employee_id, // Normalize id to employee_id for compatibility with standard hooks
            }));
        }
        return data;
    },

    getById: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee/${id}/detail/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/employee/employee/${id}/delete/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getStatusChangeHistory: async (id) => {
        const url = `${API_BASE_URL}/api/employee/employee/${id}/status-change-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getPersonalInfoHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/personal-information/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/personal-information/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getContactInfoHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/contact-information/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/contact-information/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getEducationalInfoHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/educational-information/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/educational-information/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getWorkExperienceInfoHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/work-experience-information/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/work-experience-information/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getNationalityInfoHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/nationality-information/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/nationality-information/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getEmergencyContactInfoHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/emergency-contact-information/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/emergency-contact-information/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};
