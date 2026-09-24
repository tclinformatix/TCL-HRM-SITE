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
        const message = error.error || error.detail || 'API request failed';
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

export const RELATIONSHIP_TYPES = [
    { value: 'SUBSIDIARY', label: 'Subsidiary', variant: 'primary', icon: 'solar:branching-paths-down-broken' },
    { value: 'SISTER', label: 'Sister Concern', variant: 'info', icon: 'solar:users-group-two-rounded-broken' },
    { value: 'PARTNER', label: 'Business Partner', variant: 'success', icon: 'solar:handshake-linear' },
    { value: 'VENDOR', label: 'Vendor', variant: 'warning', icon: 'solar:box-broken' },
    { value: 'CLIENT', label: 'Client', variant: 'purple', icon: 'solar:user-check-broken' },
    { value: 'COMPETITOR', label: 'Competitor', variant: 'danger', icon: 'solar:shield-warning-broken' },
    { value: 'OTHER', label: 'Other', variant: 'secondary', icon: 'solar:link-broken' },
];

export const getRelationshipTypeConfig = (type) => {
    const match = RELATIONSHIP_TYPES.find((t) => t.value === type);
    return match || { value: type, label: type, variant: 'secondary', icon: 'solar:link-broken' };
};

export const companyRelationshipApi = {
    /**
     * Loads static choices (companies, relationship_types)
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
        const url = `${API_BASE_URL}/api/business_company/company-relationship/utils/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch paginated list of relationships
     */
    get: async (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
        const queryParams = new URLSearchParams();

        if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
            const {
                companyId,
                company_id,
                company,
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
            if (p || page) queryParams.append('page', p || page);
            if (ps || page_size || pageSize) queryParams.append('page_size', ps || page_size || pageSize);
            if (s || search) queryParams.append('search', s || search);

            const allFilters = { ...rest, ...(typeof f === 'object' ? f : {}) };
            Object.entries(allFilters).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id' && key !== 'company') {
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
                if (val !== undefined && val !== null && val !== '' && key !== 'companyId' && key !== 'company_id' && key !== 'company') {
                    queryParams.append(key, val);
                }
            });
        }

        const queryString = queryParams.toString();
        const url = `${API_BASE_URL}/api/business_company/company-relationship/fetch-all/${queryString ? `?${queryString}` : ''}`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Get single relationship details by ID
     */
    getById: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/${id}/details/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Create relationship
     */
    create: async (data) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/create/`;
        const response = await fetch(url, {
            method: 'POST',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Update relationship
     */
    update: async (id, data) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/${id}/update/`;
        const response = await fetch(url, {
            method: 'PATCH',
            headers: getJsonHeaders(),
            body: JSON.stringify(data),
        });
        return await handleApiError(response);
    },

    /**
     * Delete relationship
     */
    delete: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/${id}/delete/`;
        const response = await fetch(url, {
            method: 'DELETE',
            headers: getJsonHeaders(),
        });
        return await handleApiError(response);
    },

    /**
     * Fetch all incoming & outgoing relationships for a specific company
     */
    getByCompany: async (companyId) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/by-company/${companyId}/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch subsidiaries of a parent company
     */
    getSubsidiaries: async (companyId) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/subsidiaries/${companyId}/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch sister concerns
     */
    getSisters: async (companyId) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/sisters/${companyId}/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Fetch business partners
     */
    getPartners: async (companyId) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/partners/${companyId}/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Get corporate hierarchy tree
     */
    getHierarchy: async (companyId) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/hierarchy/${companyId}/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Record-level audit history
     */
    getHistory: async (id) => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/${id}/history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },

    /**
     * Model-wide audit history
     */
    getModelHistory: async () => {
        const url = `${API_BASE_URL}/api/business_company/company-relationship/model-history/`;
        const response = await fetch(url, { headers: getJsonHeaders() });
        return await handleApiError(response);
    },
};

export default companyRelationshipApi;
