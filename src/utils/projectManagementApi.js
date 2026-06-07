import { ERP_BASE_URL } from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

/**
 * Get authorization headers
 */
const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

/**
 * Handle API errors
 */
const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        console.error(error);
        const message = error.error || error.detail || 'API request failed';
        // Extract the human-readable string from Python repr of non_field_errors, e.g.:
        // "... {'non_field_errors': [ErrorDetail(string='Some message.', code='invalid')]}"
        const nonFieldMatch = message.match(/non_field_errors.*?string='([^']+)'/);
        throw new Error(nonFieldMatch ? nonFieldMatch[1] : message);
    }
    return response.json();
};

/******************** API Functions ********************/
export const projectTypeApi = {
    getUtils: async () => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-management-utils/project-type/utils`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    get: async (compId, page = 1, pageSize = 10, search = '') => {
        const queryParams = new URLSearchParams();
        if (compId) queryParams.append('company_id', compId);
        if (page) queryParams.append('page', page);
        if (pageSize) queryParams.append('page_size', pageSize);
        if (search) queryParams.append('search', search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-types/fetch-project-types/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (typeId) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/${typeId}/get-project-type/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/create-project-type/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/${id}/update-project-type/`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-types/${id}/delete-project-type/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/project-types/${id}/get-project-type-history/`
            : `${API_BASE_URL}/api/project-management/project-types/get-project-type-model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const projectApi = {

    getUtils: async (params = {}) => {

        const queryParams = new URLSearchParams();

        if(params.companyId)   queryParams.append('company_id', params.companyId);
        if(params.location_id) queryParams.append('location_id', params.location_id);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/project/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`, {
                headers: getHeaders()
            });
        return handleApiError(response);
    },

    get: async (params = {}) => {
        
        const queryParams = new URLSearchParams();
        
        if(params.companyId)   queryParams.append('company_id',   params.companyId);
        if(params.projectType) queryParams.append('project_type', params.projectType);
        if(params.location_id) queryParams.append('location',     params.location_id);
        if(params.manager_id)  queryParams.append('manager',      params.manager_id);
        if(params.search)      queryParams.append('search',       params.search);// Name, Code, Short Name
        if(params.page)        queryParams.append('page',         params.page);
        if(params.pageSize)    queryParams.append('page_size',    params.pageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/fetch-projects/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    getById: async (projectCode) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/get-project/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/create-project/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    update: async (projectCode, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/update-project/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    delete: async (projectCode) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/delete-project/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (projectCode = null) => {
        const url = projectCode
            ? `${API_BASE_URL}/api/project-management/projects/${projectCode}/get-project-history/`
            : `${API_BASE_URL}/api/project-management/projects/get-project-model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getStatistics: async (projectCode) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/projects/${projectCode}/get-project-statistics/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export const projectWorkApi = {

    /**
     * Fetch all project works with optional filters.
     * @param {Object} params
     * @param {string}  params.companyId   - (Required) Company UUID
     * @param {string} [params.projectCode] - Filter by project code
     * @param {string} [params.status]      - Filter by status: pending | planned | in_progress | paused | delayed | cancelled | completed | closed
     * @param {string} [params.parentWork]  - Filter by parent work ID
     * @param {string} [params.search]      - Search by name or other fields
     * @param {number} [params.page]        - Page number for pagination
     */
    getAll: async (params = {}) => {
        const queryParams = new URLSearchParams();

        if (params.companyId)    queryParams.append('company_id',  params.companyId);
        if (params.projectCode)  queryParams.append('project',     params.projectCode);
        if (params.status)       queryParams.append('status',      params.status);
        if (params.parentWork)   queryParams.append('parent_work', params.parentWork);
        if (params.search)       queryParams.append('search',      params.search);
        if (params.page)         queryParams.append('page',        params.page);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/fetch-project-works/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch a single project work by its ID.
     * @param {string} workId - The project work ID
     */
    getById: async (workId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/get-project-work/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new project work.
     * @param {Object} data
     * @param {string} data.project          - Project code (e.g. "SAM-494")
     * @param {string} data.project_work_name - Name of the work item
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/create-project-work/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Partially update a project work (PATCH — send only changed fields).
     * @param {string} workId - The project work ID
     * @param {Object} data   - Fields to update
     */
    update: async (workId, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/update-project-work/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Change the status of a project work.
     * @param {string} workId - The project work ID
     * @param {string} status - New status: pending | planned | in_progress | paused | delayed | cancelled | completed | closed
     */
    updateStatus: async (workId, status) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/change-status/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ status }),
            }
        );
        return handleApiError(response);
    },

    /**
     * Permanently delete a project work.
     * @param {string} workId - The project work ID
     */
    delete: async (workId) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-works/${workId}/delete-project-work/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit history.
     * - If workId is provided  → returns history for that specific work record.
     * - If workId is omitted   → returns the full model-level history for all works.
     * @param {string|null} [workId]
     */
    getHistory: async (workId = null) => {
        const url = workId
            ? `${API_BASE_URL}/api/project-management/project-works/${workId}/get-project-works-history/`
            : `${API_BASE_URL}/api/project-management/project-works/get-project-works-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const boqHeaderApi = {

    /**
     * Fetch BOQ header utils.
     * - No params              → { companies, boq_header_statuses }
     * - With companyId         → adds { projects }
     * - With companyId + projectCode → adds { project_works }
     * @param {Object} [params]
     * @param {string} [params.companyId]
     * @param {string} [params.projectCode]
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();

        if (params.companyId)   queryParams.append('company_id',   params.companyId);
        if (params.projectCode) queryParams.append('project_code', params.projectCode);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/boq-header/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch BOQ headers with optional filters.
     * @param {Object} params
     * @param {string}  params.companyId    - (Required) Company UUID
     * @param {string} [params.projectCode] - Filter by project code
     * @param {string} [params.projectWork] - Filter by project work ID
     * @param {string} [params.status]      - Filter by status: draft | pending | approved
     * @param {string} [params.search]      - Search by title, version, or code
     * @param {number} [params.page]        - Page number for pagination
     */
    get: async (params = {}) => {
        const queryParams = new URLSearchParams();

        if (params.companyId)   queryParams.append('company_id',   params.companyId);
        if (params.projectCode) queryParams.append('project_code', params.projectCode);
        if (params.projectWork) queryParams.append('project_work_id', params.projectWork);
        if (params.status)      queryParams.append('status',       params.status);
        if (params.search)      queryParams.append('search',       params.search);
        if (params.page)        queryParams.append('page',         params.page);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/fetch-boq-header/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch a single BOQ header by its numeric PK.
     * @param {number} id
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/get-boq-header/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new BOQ header.
     * @param {Object} data
     * @param {string} data.project      - Project code (e.g. "SAM-494")
     * @param {string} data.project_work - Project work ID (e.g. "SAM-SAM-494-001")
     * @param {string} data.title        - BOQ header title
     * @param {number} data.version      - Version number
     */
    create: async (data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/create-boq-header/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Update a BOQ header.
     * @param {number} id
     * @param {Object} data
     * @param {string} data.title
     * @param {number} [data.version]
     * @param {string} [data.status]  - draft | pending | approved
     */
    update: async (id, data) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/update-boq-header/`,
            {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            }
        );
        return handleApiError(response);
    },

    /**
     * Delete a BOQ header by its numeric PK.
     * @param {number} id
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/delete-boq-header/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    /**
     * Fetch audit history.
     * - If id is provided → returns history for that specific BOQ header.
     * - If id is omitted  → returns the full model-level history for all BOQ headers.
     * @param {number|null} [id]
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/boq-management/boq-header/${id}/get-boq-header-history/`
            : `${API_BASE_URL}/api/project-management/boq-management/boq-header/get-boq-header-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const boqLineItemApi = {

    /**
     * Fetch BOQ line item utils.
     * - No params                              → { companies }
     * - With companyId                         → adds { projects, work_breakdowns, units }
     * - With companyId + projectCode           → adds { boq_headers }
     * @param {Object}  [params]
     * @param {string}  [params.companyId]
     * @param {string}  [params.projectCode]
     */
    getUtils: async ({ companyId, projectCode } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId)   queryParams.append('company_id',   companyId);
        if (projectCode) queryParams.append('project_code', projectCode);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/project-management-utils/boq-header-line-items/utils${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch all BOQ line items across projects / BOQ headers (company-scoped).
     * @param {Object}  [params]
     * @param {string}  [params.companyId]
     * @param {string}  [params.projectCode]
     * @param {string}  [params.boqHeaderCode]
     * @param {number}  [params.workBreakdownId]
     * @param {number}  [params.page]
     * @param {string}  [params.search]
     */
    getAllCompany: async ({ companyId, projectCode, boqHeaderCode, workBreakdownId, page, search } = {}) => {
        const queryParams = new URLSearchParams();
        if (companyId)       queryParams.append('company_id',        companyId);
        if (projectCode)     queryParams.append('project_code',      projectCode);
        if (boqHeaderCode)   queryParams.append('boq_header_code',   boqHeaderCode);
        if (workBreakdownId) queryParams.append('work_breakdown_id', workBreakdownId);
        if (page)            queryParams.append('page',              page);
        if (search)          queryParams.append('search',            search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/fetch-company-boq-header-line-items/${queryParams.toString() ? '?' + queryParams.toString() : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Fetch BOQ line items for a BOQ header.
     * @param {Object} params
     * @param {string} params.boqHeaderCode - (Required) BOQ header code
     * @param {number} [params.page]
     */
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

    /**
     * Fetch a single BOQ line item by its numeric PK.
     * @param {number} id
     */
    getById: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/${id}/get-boq-header-line-item/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Create a new BOQ line item.
     * @param {Object} data
     * @param {number} data.boq_header
     * @param {number} data.work_breakdown
     * @param {string} data.description
     * @param {string} data.unit
     * @param {number} data.quantity
     * @param {number} data.rate
     * @param {number} data.estimated_cost
     * @param {string} [data.reference_to_client_BOQ]
     */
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

    /**
     * Update a BOQ line item (full update).
     * @param {number} id
     * @param {Object} data
     */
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

    /**
     * Delete a BOQ line item by its numeric PK.
     * @param {number} id
     */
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

    /**
     * Fetch audit history.
     * - If id is provided → returns history for that specific line item.
     * - If id is omitted  → returns the full model-level history for all line items.
     * @param {number|null} [id]
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/${id}/get-boq-header-line-item-history`
            : `${API_BASE_URL}/api/project-management/boq-management/boq-header-line-items/get-boq-header-line-item-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};

export const boqBudgetingApi = {

    /**
     * Fetch budgeting header utils.
     * - No params                              → { status, companies }
     * - With companyId                         → adds { projects }
     * - With companyId + projectCode           → adds { boq_headers }
     * - With companyId + projectCode + boqHeaderPk → adds { boq_header_items }
     * @param {Object} [params]
     * @param {string} [params.companyId]
     * @param {string} [params.projectCode]
     * @param {string|number} [params.boqHeaderPk]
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
     * @param {Object} params
     * @param {string}  params.companyId    - (Required) Company UUID
     * @param {string} [params.projectCode] - Filter by project code
     * @param {string} [params.status]      - Filter by status
     * @param {string} [params.search]      - Search by title
     * @param {number} [params.page]        - Page number for pagination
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
     * @param {Object} data
     * @param {string} data.boq_header_line - BOQ item ID (string)
     * @param {string} data.title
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
     * @param {string} id - UUID
     * @param {Object} data
     * @param {string} data.title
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
     * @param {string} id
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
     * - If id is provided → record-level history for that budgeting header.
     * - If id is omitted  → model-level history for all budgeting headers.
     * @param {string|null} [id]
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
     * @param {string} id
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
     * @param {string} id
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
     * @param {string} id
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
     * @param {string} id
     */
    resubmit: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-header/${id}/resubmit-approval/`,
            { method: 'POST', headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export const boqBudgetingLineApi = {

    /**
     * Fetch budgeting line item utils (item types, item categories, sub-categories, items, units,
     * and — when cascading filter params are provided — projects, boq_headers,
     * boq_header_line_items, boq_budgeting_headers, boq_budgeting_versions).
     * @param {Object} params
     * @param {string} [params.companyId]             - Company UUID
     * @param {string} [params.itemCategoryPk]        - Filter item_sub_category by category
     * @param {string} [params.itemSubcategoryPk]     - Filter items by sub-category
     * @param {string} [params.projectCode]           - Filter boq_headers by project
     * @param {string} [params.boqHeaderPk]           - Filter boq_header_line_items by BOQ header
     * @param {string} [params.boqHeaderLineItemPk]   - Filter boq_budgeting_headers by BOQ line item
     * @param {string} [params.boqBudgetingHeaderPk]  - Filter boq_budgeting_versions by budget header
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
     * @param {Object} params
     * @param {string}  params.budgetHeaderId - (Required) Budget header UUID
     * @param {number} [params.page]
     * @param {number} [params.versionId]
     * @param {string} [params.search]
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
     * Fetch budgeting line items across all budget headers for a company (general/list view).
     * @param {Object} params
     * @param {string}  params.companyId             - (Required) Company UUID
     * @param {string} [params.projectCode]          - Filter by project
     * @param {string} [params.boqHeaderPk]          - Filter by BOQ header
     * @param {string} [params.boqHeaderLineItemPk]  - Filter by BOQ line item
     * @param {string} [params.boqBudgetingHeaderId] - Filter by budget header
     * @param {string} [params.versionId]            - Filter by version
     * @param {number} [params.page]
     * @param {string} [params.search]
     */
    getAllCompany: async ({
        companyId, projectCode, boqHeaderPk, boqHeaderLineItemPk,
        boqBudgetingHeaderId, versionId, page, search,
    } = {}) => {
        const queryParams = new URLSearchParams();
        queryParams.append('company_id', companyId);
        if (projectCode)          queryParams.append('project_code',             projectCode);
        if (boqHeaderPk)          queryParams.append('boq_header_pk',            boqHeaderPk);
        if (boqHeaderLineItemPk)  queryParams.append('boq_header_line_item_pk',  boqHeaderLineItemPk);
        if (boqBudgetingHeaderId) queryParams.append('boq_budgeting_header_id',  boqBudgetingHeaderId);
        if (versionId)            queryParams.append('version_id',               versionId);
        if (page)                 queryParams.append('page',                     page);
        if (search)               queryParams.append('search',                   search);

        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/fetch-company-boq-budgeting-line/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Get a single budgeting line item by UUID.
     * @param {string} id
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
     * @param {Object} data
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
     * @param {string} id
     * @param {Object} data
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
     * Note: The API uses the same URL as update but with DELETE method.
     * @param {string} id
     */
    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/update-boq-budgeting-line/`,
            { method: 'DELETE', headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Check if the current user can update a budgeting line item.
     * @param {string} id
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
     * - If id is provided → record-level history for that line item.
     * - If id is omitted  → model-level history for all line items.
     * @param {string|null} [id]
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/${id}/get-boq-budgeting-line-history/`
            : `${API_BASE_URL}/api/project-management/budgeting-and-estimation/boq-budgeting-line/get-boq-budgeting-line-model-history/`;

        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },
};