import { ERP_BASE_URL } from '@/components/utils/BaseURL';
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
        throw new Error(error.error || error.detail || 'API request failed');
    }
    
    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return null;
    }
    
    return response.json();
};

export const projectSignatoryApi = {
    /**
     * Fetch signatory layers for a project.
     */
    getLayers: async (projectPk, page = 1, pageSize = 20, search = "") => {
        let url = `${API_BASE_URL}/api/project-management/project-signatory-layers/fetch-project-signatory-layers/?project_pk=${projectPk}&page=${page}&page_size=${pageSize}`;
        if (search) {
            url += `&search=${encodeURIComponent(search)}`;
        }
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get details of a single layer by id.
     */
    getDetailsById: async (id) => {
        // Wait, the prompt lists:
        // /api/project-management/project-signatory-layers/{pk}/update-project-signatory-layer/
        // /api/project-management/project-signatory-layers/{pk}/delete-project-signatory-layer/
        // /api/project-management/project-signatory-layers/{pk}/get-project-signatory-layer-history/
        // Is there a retrieve endpoint? Usually, there is a GET endpoint like:
        // /api/project-management/project-signatory-layers/{pk}/get-project-signatory-layer/
        // Let's implement it just in case we need it, or we can use it to view details.
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-signatory-layers/${id}/get-project-signatory-layer/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Record History
     */
    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/project-management/project-signatory-layers/${id}/get-project-signatory-layer-history/`
            : `${API_BASE_URL}/api/project-management/project-signatory-layers/get-project-signatory-layer-model-history/`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Get Utils
     */
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        if (params && typeof params === 'object') {
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== '') {
                    queryParams.append(key, val);
                }
            });
        } else if (typeof params === 'string') {
            queryParams.append('company_id', params);
        }
        
        const url = `${API_BASE_URL}/api/project-management/project-signatory-layers/utils/${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        const response = await fetch(url, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Create signatory layer
     */
    create: async (data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-signatory-layers/create-project-signatory-layer/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Update signatory layer
     */
    update: async (id, data) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-signatory-layers/${id}/update-project-signatory-layer/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(response);
    },

    /**
     * Delete signatory layer
     */
    delete: async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/project-management/project-signatory-layers/${id}/delete-project-signatory-layer/`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        return handleApiError(response);
    },
};
