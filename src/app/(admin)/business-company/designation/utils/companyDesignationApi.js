import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';
import { downloadBlobResponse, saveBlob } from '@/utils/downloadBlob';

const API_BASE_URL = BaseURL;

const getJsonHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const getAuthOnlyHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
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
     * Bulk create designations in an atomic transaction (Manual Batch Entry)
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
     * Download template for bulk upload (Excel .xlsx, CSV .zip, or JSON .json)
     */
    downloadTemplate: async (companyId, format = 'xlsx') => {
        const endpointMap = {
            xlsx: 'template/excel',
            excel: 'template/excel',
            csv: 'template/csv',
            json: 'template/json',
        };
        const segment = endpointMap[format] || 'template/excel';
        const url = `${API_BASE_URL}/api/business_company/company-designation/${segment}/?company_id=${companyId}`;

        if (format === 'json') {
            const response = await fetch(url, { headers: getJsonHeaders() });
            const data = await handleApiError(response);
            const jsonStr = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            saveBlob(blob, 'Designation_Template.json');
            return 'Designation_Template.json';
        }

        const response = await fetch(url, { headers: getAuthOnlyHeaders() });
        const fallbackName = format === 'csv' ? 'Designation_Template.zip' : 'Designation_Template.xlsx';
        return downloadBlobResponse(response, fallbackName);
    },

    /**
     * Upload bulk designation file (Excel, CSV, or JSON)
     */
    uploadBulkFile: async (companyId, file, format = 'xlsx', strictMode = false) => {
        const endpointMap = {
            xlsx: 'upload/excel',
            excel: 'upload/excel',
            csv: 'upload/csv',
            json: 'upload/json',
        };
        const segment = endpointMap[format] || 'upload/excel';
        const url = `${API_BASE_URL}/api/business_company/company-designation/${segment}/`;

        const formData = new FormData();
        formData.append('company_id', companyId);
        formData.append('file', file);
        if (strictMode) {
            formData.append('strict_mode', 'true');
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: getAuthOnlyHeaders(),
            body: formData,
        });
        return await handleApiError(response);
    },

    /**
     * Poll job status and progress
     */
    getJobStatus: async (jobId) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${jobId}/job-status/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch validated/invalid rows for the job
     */
    getJobRows: async (jobId, { page = 1, pageSize = 25, search = '', state = 'all' } = {}) => {
        const params = new URLSearchParams({
            page: String(page),
            page_size: String(pageSize),
        });
        if (search) params.append('search', search);
        if (state && state !== 'all') params.append('state', state);

        const url = `${API_BASE_URL}/api/business_company/company-designation/${jobId}/job-rows/?${params.toString()}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Download excel error report of invalid rows
     */
    downloadErrorReport: async (jobId, format = 'xlsx') => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${jobId}/job-error-report/?format=${format}`;
        const response = await fetch(url, { headers: getAuthOnlyHeaders() });
        return downloadBlobResponse(response, 'Designation_Bulk_Errors.xlsx');
    },

    /**
     * Commit validated job rows into real designations
     */
    commitJob: async (jobId, skipInvalid = true) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${jobId}/job-commit/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify({ skip_invalid: skipInvalid }),
        });
        return await handleApiError(response);
    },

    /**
     * Cancel the upload job
     */
    cancelJob: async (jobId) => {
        const url = `${API_BASE_URL}/api/business_company/company-designation/${jobId}/job-cancel/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    /**
     * Fetch historical bulk upload jobs
     */
    getJobHistory: async (companyId, { page = 1, pageSize = 20 } = {}) => {
        const params = new URLSearchParams({
            company_id: String(companyId),
            page: String(page),
            page_size: String(pageSize),
        });
        const url = `${API_BASE_URL}/api/business_company/company-designation/job-history/?${params.toString()}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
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

/**
 * Standard bulk upload client instance for Designation (pointing to HRM API).
 */
export const designationBulkApi = createBulkApi('/api/business_company/company-designation', BaseURL);

export default companyDesignationApi;
