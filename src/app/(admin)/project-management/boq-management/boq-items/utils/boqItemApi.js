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

export const boqLineItemApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (typeof params === 'object' && params !== null) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    // Map camelCase fields to snake_case query params
                    let k = key;
                    if (key === 'companyId') k = 'company_id';
                    else if (key === 'projectCode') k = 'project_code';
                    else if (key === 'workTypeId') k = 'work_type_id';
                    queryParams.append(k, value);
                }
            });
        }

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/boq-header-line-items/utils${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getAllCompany: async ({ companyId, projectCode, boqHeaderCode, workBreakdownId, page, pageSize, search } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId)       queryParams.append('company_id',        companyId);
        if (projectCode)     queryParams.append('project_code',      projectCode);
        if (boqHeaderCode)   queryParams.append('boq_header_code',   boqHeaderCode);
        if (workBreakdownId) queryParams.append('work_breakdown_id', workBreakdownId);
        if (page)            queryParams.append('page',              page);
        if (pageSize)        queryParams.append('page_size',         pageSize);
        if (search)          queryParams.append('search',            search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/fetch-company-boq-header-line-items/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getAll: async ({ boqHeaderCode, page, search } = {}) => {
        const queryParams = new URLSearchParams();
        if (boqHeaderCode) queryParams.append('boq_header_code', boqHeaderCode);
        if (page)          queryParams.append('page',            page);
        if (search)        queryParams.append('search',          search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/fetch-boq-header-line-items/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/${id}/get-boq-header-line-item/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/create-boq-header-line-item/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/${id}/update-boq-header-line-item/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/${id}/delete-boq-header-line-item/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/${id}/get-boq-header-line-item-history`
            : `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/get-boq-header-line-item-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    exportPdf: async (boqItemId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/reports/boq-item-statement/pdf/?boq_item_id=${boqItemId}`,
            { headers: getHeaders() }
        );
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || error.detail || 'Failed to export PDF.');
        }
        return response.blob();
    },
};

export const boqLineItemBulkApi = createBulkApi(
    '/api/project-management/boq-management/boq-header-line-items/bulk',
);

export const boqBudgetingApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.companyId)   queryParams.append('company_id',    params.companyId);
        if (params.projectCode) queryParams.append('project_code',  params.projectCode);
        if (params.boqHeaderPk) queryParams.append('boq_header_pk', params.boqHeaderPk);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/boq-budgeting-header/utils${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.companyId)   queryParams.append('company_id',   params.companyId);
        if (params.projectCode) queryParams.append('project_code', params.projectCode);
        if (params.status)      queryParams.append('status',       params.status);
        if (params.search)      queryParams.append('search',       params.search);
        if (params.page)        queryParams.append('page',         params.page);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/fetch-boq-budgeting-header/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/create-boq-budgeting-header/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/update-boq-budgeting-header/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/delete-boq-budgeting-header/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/get-boq-budgeting-header-history/`
            : `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/get-boq-budgeting-header-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};
