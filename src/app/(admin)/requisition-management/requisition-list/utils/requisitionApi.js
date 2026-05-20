import { ERP_BASE_URL } from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

/**
 * Build request headers for authenticated JSON API calls.
 */
const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

/**
 * Normalize API responses and throw on non-2xx.
 */
const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        throw new Error(error.error || error.detail || 'API request failed');
    }
    return response.json();
};

// ==================== REQUISITION API ====================

export const requisitionApi = {
    /**
     * Fetch a paginated list of requisitions with filters.
     *
     * @param {Object} params
     * @param {string} [params.search]        - Search in requisition_no, description, remarks
     * @param {string} [params.project]       - Filter by project code
     * @param {string} [params.status]        - Filter by status
     * @param {string} [params.created_by]    - Filter by creator employee ID
     * @param {string} [params.requested_by]  - Filter by requester employee ID
     * @param {string} [params.date_from]     - Filter by created_at >= date (YYYY-MM-DD)
     * @param {string} [params.date_to]       - Filter by created_at <= date (YYYY-MM-DD)
     * @param {string} [params.priority]      - Filter by priority
     * @param {number} [params.page]          - Page number
     * @param {number} [params.page_size]     - Items per page
     */
    getAll: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (params.search)       queryParams.append('search', params.search);
        if (params.project)      queryParams.append('project', params.project);
        if (params.status)       queryParams.append('status', params.status);
        if (params.priority)     queryParams.append('priority', params.priority);
        if (params.created_by)   queryParams.append('created_by', params.created_by);
        if (params.requested_by) queryParams.append('requested_by', params.requested_by);
        if (params.date_from)    queryParams.append('date_from', params.date_from);
        if (params.date_to)      queryParams.append('date_to', params.date_to);
        if (params.page && params.page !== 0) queryParams.append('page', params.page);
        if (params.page_size)    queryParams.append('page_size', params.page_size);
        if (params.company)      queryParams.append('company', params.company);

        const qs = queryParams.toString();
        const url = `${API_BASE_URL}/api/requisition-management/requisitions/fetch-requisitions/${qs ? '?' + qs : ''}`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch a single requisition by ID.
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisitions/${id}/get-requisition/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new requisition (DRAFT status).
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisitions/create-requisition/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update an existing requisition.
     */
    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisitions/${id}/update-requisition/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete a requisition (only DRAFT status).
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisitions/${id}/delete-requisition/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Submit a requisition (DRAFT → SUBMITTED).
     */
    submit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisitions/${id}/submit-requisition/`,
            {
                method: 'POST',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch change history for a requisition.
     * If id is null, returns model-level history.
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/requisition-management/requisitions/${id}/get-history/`
            : `${API_BASE_URL}/api/requisition-management/requisitions/get-model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    /**
     * Fetch utils/lookups for filter dropdowns (projects, statuses, employees).
     */
    getUtils: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisitions/get-summary/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch company, status/priority and optional projects/employees using company_id.
     */
    getManagementUtils: async (companyId = null) => {
        let url = `${API_BASE_URL}/api/requisition-management/requisition-management-utils/informations/utils/`;
        if (companyId) {
            url += `?company_id=${companyId}`;
        }
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    // ── Create-requisition form lookups ──────────────────────────────────────

    /** Projects accessible to the current user's company. */
    getProjects: async () => {
        const res = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisition-management-utils/projects/`,
            { headers: getHeaders() }
        );
        const data = await handleApiError(res);
        return Array.isArray(data) ? data : (data.results ?? []);
    },

    /** Active employees for the current user's company. */
    getEmployees: async () => {
        const res = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisition-management-utils/employees/`,
            { headers: getHeaders() }
        );
        const data = await handleApiError(res);
        return Array.isArray(data) ? data : (data.results ?? []);
    },

    /** Cost centres, optionally scoped to a project UUID. */
    getCostCenters: async (projectId = null) => {
        const qs = projectId ? `?project=${projectId}` : '';
        const res = await fetch(
            `${API_BASE_URL}/api/requisition-management/requisition-management-utils/cost-centers/${qs}`,
            { headers: getHeaders() }
        );
        const data = await handleApiError(res);
        return Array.isArray(data) ? data : (data.results ?? []);
    },

    /** All active warehouses (from/to store dropdowns). */
    getWarehouses: async () => {
        const res = await fetch(
            `${API_BASE_URL}/api/inventory-management/warehouses/fetch-warehouses/`,
            { headers: getHeaders() }
        );
        const data = await handleApiError(res);
        return Array.isArray(data) ? data : (data.results ?? []);
    },
};
