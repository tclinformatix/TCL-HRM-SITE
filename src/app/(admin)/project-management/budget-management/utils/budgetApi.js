import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const API_BASE_URL = ERP_BASE_URL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        console.error(error);
        const message = error.error || error.detail || 'API request failed';
        const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/);
        throw new Error(nonFieldMatch ? nonFieldMatch[1] : message);
    }
    return response.json();
};

export const budgetApi = {
    /**
     * Fetch budgeting header utils.
     */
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

    /**
     * Fetch budgeting headers with optional filters.
     */
    get: async ({ companyId, projectCode, status, search, page, pageSize } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId)          queryParams.append('company_id',   companyId);
        if (projectCode)        queryParams.append('project_code', projectCode);
        if (status)             queryParams.append('status',       status);
        if (search)             queryParams.append('search',       search);
        if (page)               queryParams.append('page',         page);
        if (pageSize)           queryParams.append('page_size',    pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/fetch-boq-budgeting-header/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new budgeting header.
     */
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

    /**
     * Update a budgeting header.
     */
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

    /**
     * Delete a budgeting header by UUID.
     */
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

    /**
     * Fetch audit history.
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/get-boq-budgeting-header-history/`
            : `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/get-boq-budgeting-header-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Get a single budgeting header by UUID.
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/get-boq-budgeting-header/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Submit a budgeting header for approval.
     */
    submitForApproval: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/submit-for-approval/`,
            { method: 'POST', headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Check if a budgeting header can be resubmitted for approval.
     */
    canResubmit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/can-resubmit-for-approval/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Resubmit a budgeting header for approval.
     */
    resubmit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/resubmit-approval/`,
            { method: 'POST', headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new draft version from a fully approved budget for revision.
     */
    resubmitAfterApproved: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/resubmit-after-approved/`,
            { method: 'POST', headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch budgeting header analysis.
     */
    getAnalysis: async (id, params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.item_type) queryParams.append('item_type', params.item_type);
        if (params.item_name) queryParams.append('item_name', params.item_name);

        const url = `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/analysis/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Export budget version breakdown analysis as PDF.
     */
    exportPDF: async (boqBudgetingHeaderId) => {
        const token = secureTokenManager.getToken('access_token');
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/reports/boq-budgeting-header/version-breakdown/pdf/?boq_budgeting_header_id=${boqBudgetingHeaderId}`,
            {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            }
        );
        if (!response.ok) {
            throw new Error('Failed to export PDF');
        }
        return response.blob();
    },
};

export const budgetLineApi = {
    /**
     * Fetch budgeting line item utils.
     */
    getUtils: async ({
        companyId, itemCategoryPk, itemSubcategoryPk,
        projectCode, boqHeaderPk, boqHeaderLineItemPk, boqBudgetingHeaderPk,
    } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId)            queryParams.append('company_id',             companyId);
        if (itemCategoryPk)       queryParams.append('item_category_pk',       itemCategoryPk);
        if (itemSubcategoryPk)    queryParams.append('item_subcategory_pk',    itemSubcategoryPk);
        if (projectCode)          queryParams.append('project_code',           projectCode);
        if (boqHeaderPk)          queryParams.append('boq_header_pk',          boqHeaderPk);
        if (boqHeaderLineItemPk)  queryParams.append('boq_header_line_item_pk', boqHeaderLineItemPk);
        if (boqBudgetingHeaderPk) queryParams.append('boq_budgeting_header_pk', boqBudgetingHeaderPk);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/boq-budgeting-line/utils?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch budgeting line items for a header.
     */
    getAll: async ({ budgetHeaderId, page, versionId, search }) => {
        const queryParams = new URLSearchParams();
        queryParams.append('boq_budgeting_header_id', budgetHeaderId);
        if (page)      queryParams.append('page',       page);
        if (versionId) queryParams.append('version_id', versionId);
        if (search)    queryParams.append('search',     search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/fetch-boq-budgeting-line/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch budgeting line items across all budget headers for a company.
     */
    getAllCompany: async ({
        companyId, projectCode, boqHeaderPk, boqHeaderLineItemPk,
        boqBudgetingHeaderId, versionId, page, pageSize, search,
    } = {}) => {
        const queryParams = new URLSearchParams();
        queryParams.append('company_id', companyId);
        if (projectCode)          queryParams.append('project_code',             projectCode);
        if (boqHeaderPk)          queryParams.append('boq_header_pk',            boqHeaderPk);
        if (boqHeaderLineItemPk)  queryParams.append('boq_header_line_item_pk',  boqHeaderLineItemPk);
        if (boqBudgetingHeaderId) queryParams.append('boq_budgeting_header_id',  boqBudgetingHeaderId);
        if (versionId)            queryParams.append('version_id',               versionId);
        if (page)                 queryParams.append('page',                     page);
        if (pageSize)             queryParams.append('page_size',                pageSize);
        if (search)               queryParams.append('search',                   search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/fetch-company-boq-budgeting-line/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Get a single budgeting line item by UUID.
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/get-boq-budgeting-line/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a budgeting line item.
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/create-boq-budgeting-line/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }
        );
        return handleApiError(response);
    },

    /**
     * Update a budgeting line item.
     */
    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/update-boq-budgeting-line/`,
            { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) }
        );
        return handleApiError(response);
    },

    /**
     * Delete a budgeting line item.
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/delete-boq-budgeting-line/`,
            { method: 'DELETE', headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Record consumption directly against a budgeting line (manual budget adjustment,
     * independent of the requisition / material-issue flow). `data`: { quantity, note }.
     * Positive quantity consumes, negative releases.
     */
    recordConsumption: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/record-consumption/`,
            { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) }
        );
        return handleApiError(response);
    },

    /**
     * Check if the current user can update a budgeting line item.
     */
    canUpdate: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/can-update-boq-budgeting-line/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit history.
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/get-boq-budgeting-line-history/`
            : `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/get-boq-budgeting-line-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

// Document-shaped: one upload always targets a single Budget Header, chosen via
// `params.budget_header_id` + `params.mode` ('update' | 'revision').
export const boqBudgetingLineBulkApi = createBulkApi(
    '/api/project-management/budgeting-and-estimation/boq-budgeting-line/bulk',
);

// Backward compatibility exports
export const boqBudgetingApi = budgetApi;
export const boqBudgetingLineApi = budgetLineApi;
