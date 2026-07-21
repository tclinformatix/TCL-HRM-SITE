import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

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
        const err = new Error(error.error || error.detail || 'API request failed');
        err.status = response.status;
        throw err;
    }
    return response.json();
};

/** Drop empty params so we never send `param=undefined`. */
const buildQuery = (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    return qs.toString();
};

const BASE = `${API_BASE_URL}/api/accounting`;

// =====================================================================
// Cost Centers — backend scopes by ?company= (CompanyModelSnapShot UUID id).
// fetch returns { data: [...] } (unpaginated); create/update return { data }.
// =====================================================================
export const costCenterApi = {
    // ---- Utils (employees / projects / locations for the create/edit modal dropdowns) ----
    getUtils: async (companyId) => {
        const url = companyId
            ? `${API_BASE_URL}/api/accounting/accounting-utils/accounting-configuration/cost-center/utils/?company_id=${companyId}`
            : `${API_BASE_URL}/api/accounting/accounting-utils/accounting-configuration/cost-center/utils/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    // ---- Cost center master ----
    getAll: async (companyId, { type, isActive, search } = {}) => {
        const q = buildQuery({ company: companyId, cost_center_type: type, is_active: isActive, search });
        const response = await fetch(`${BASE}/cost-center/fetch/?${q}`, { headers: getHeaders() });
        return handleApiError(response);
    },
    get: async (id, companyId) => {
        const response = await fetch(`${BASE}/cost-center/${id}/get/?${buildQuery({ company: companyId })}`, { headers: getHeaders() });
        return handleApiError(response);
    },
    create: async (data, companyId) => {
        const response = await fetch(`${BASE}/cost-center/create/?${buildQuery({ company: companyId })}`, {
            method: 'POST', headers: getHeaders(), body: JSON.stringify(data),
        });
        return handleApiError(response);
    },
    update: async (id, data, companyId) => {
        const response = await fetch(`${BASE}/cost-center/${id}/update/?${buildQuery({ company: companyId })}`, {
            method: 'PATCH', headers: getHeaders(), body: JSON.stringify(data),
        });
        return handleApiError(response);
    },
    delete: async (id, companyId) => {
        const response = await fetch(`${BASE}/cost-center/${id}/delete/?${buildQuery({ company: companyId })}`, {
            method: 'DELETE', headers: getHeaders(),
        });
        return handleApiError(response);
    },
    deactivate: async (id, companyId) => {
        const response = await fetch(`${BASE}/cost-center/${id}/deactivate/?${buildQuery({ company: companyId })}`, {
            method: 'POST', headers: getHeaders(),
        });
        return handleApiError(response);
    },
    getModelHistory: async () => {
        const response = await fetch(`${BASE}/cost-center/model-history/`, { headers: getHeaders() });
        return handleApiError(response);
    },

    // ---- Cost center / project types ----
    types: {
        getAll: async (companyId) => {
            const response = await fetch(`${BASE}/cost-center-type/fetch/?${buildQuery({ company: companyId })}`, { headers: getHeaders() });
            return handleApiError(response);
        },
        create: async (data, companyId) => {
            const response = await fetch(`${BASE}/cost-center-type/create/?${buildQuery({ company: companyId })}`, {
                method: 'POST', headers: getHeaders(), body: JSON.stringify(data),
            });
            return handleApiError(response);
        },
        update: async (id, data, companyId) => {
            const response = await fetch(`${BASE}/cost-center-type/${id}/update/?${buildQuery({ company: companyId })}`, {
                method: 'PATCH', headers: getHeaders(), body: JSON.stringify(data),
            });
            return handleApiError(response);
        },
        delete: async (id, companyId) => {
            const response = await fetch(`${BASE}/cost-center-type/${id}/delete/?${buildQuery({ company: companyId })}`, {
                method: 'DELETE', headers: getHeaders(),
            });
            return handleApiError(response);
        },
    },
};
