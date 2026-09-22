import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

const getJsonHeaders = () => {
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
        const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/);
        const err = new Error(
            nonFieldMatch
                ? nonFieldMatch[1]
                : typeof message === 'object'
                ? JSON.stringify(message)
                : message
        );
        err.status = response.status;
        err.body = error;
        throw err;
    }

    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }

    return response.json();
};

export const companyDesignationApi = {
    /**
     * Fetch form utils and lookups (companies, departments, employees)
     */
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
        const url = `${API_BASE_URL}/api/business_company/company-designation/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch list of designations with server-side pagination, search, and filters
     */
    get: async (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
        const queryParams = new URLSearchParams();
        queryParams.append('paginated', 'true');

        if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
            const {
                companyId,
                company_id,
                company,
                departmentId,
                department_id,
                page: p,
                pageSize: ps,
                page_size,
                search: s,
                filters: f = {},
                ...rest
            } = compIdOrParams;

            const cid = companyId || company_id || company;
            if (cid && cid !== 'global') {
                queryParams.append('company_id', cid);
            }
            const deptId = departmentId || department_id;
            if (deptId) {
                queryParams.append('department_id', deptId);
            }
            if (p || page) queryParams.append('page', p || page);
            if (ps || page_size || pageSize) queryParams.append('page_size', ps || page_size || pageSize);
            if (s || search) queryParams.append('search', s || search);

            const allFilters = { ...rest, ...(typeof f === 'object' ? f : {}) };
            Object.entries(allFilters).forEach(([key, val]) => {
                if (
                    val !== undefined &&
                    val !== null &&
                    val !== '' &&
                    key !== 'companyId' &&
                    key !== 'company_id' &&
                    key !== 'company' &&
                    key !== 'paginated'
                ) {
                    queryParams.append(key, val);
                }
            });
        } else {
            if (compIdOrParams && compIdOrParams !== 'global') {
                queryParams.append('company_id', compIdOrParams);
            }
            if (page) queryParams.append('page', page);
            if (pageSize) queryParams.append('page_size', pageSize);
            if (search) queryParams.append('search', search);
            Object.entries(filters || {}).forEach(([key, val]) => {
                if (
                    val !== undefined &&
                    val !== null &&
                    val !== '' &&
                    key !== 'companyId' &&
                    key !== 'company_id' &&
                    key !== 'company' &&
                    key !== 'paginated'
                ) {
                    queryParams.append(key, val);
                }
            });
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/company-designation/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Retrieve complete details of a designation including assigned employees
     */
    getById: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${id}/details/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Create a single designation
     */
    create: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Bulk create designations in an atomic transaction
     */
    bulkCreate: async (designations) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/bulk-create/`;
        const payload = Array.isArray(designations) ? { designations } : designations;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(payload),
        });
        return await handleApiError(response);
    },

    /**
     * Assign a single employee to a designation
     */
    assignEmployee: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/assign-employee/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Bulk assign employees to a designation
     */
    bulkAssignEmployees: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/bulk-assign/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Remove employee from designation
     */
    removeEmployee: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/remove-employee-designation/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Update an existing designation
     */
    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Delete a designation
     */
    delete: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    /**
     * Fetch audit log history for a specific designation record
     */
    getHistory: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${id}/history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch model-wide audit logs
     */
    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch employees assigned to a designation
     */
    getEmployees: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${id}/employees/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch designations by department
     */
    getByDepartment: async (departmentId) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/by-department/${departmentId}/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },
};

export default companyDesignationApi;
