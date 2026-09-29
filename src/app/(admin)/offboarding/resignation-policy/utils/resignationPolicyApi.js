import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

const API_BASE_URL = BaseURL;

const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

export const resignationPolicyApi = {
    getUtils: async (params = {}) => {
        const queryParams = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== undefined && val !== null && val !== '') {
                const apiKey = key === 'companyId' || key === 'company' ? 'company_id' : key;
                queryParams.append(apiKey, val);
            }
        });

        const queryString = queryParams.toString();
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/utils/${queryString ? '?' + queryString : ''}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    get: async ({ companyId, company_id, search, page = 1, pageSize = 20, page_size } = {}) => {
        const queryParams = new URLSearchParams();
        const resolvedCompanyId = companyId || company_id;
        if (resolvedCompanyId) queryParams.append('company_id', resolvedCompanyId);
        if (search) queryParams.append('search', search);
        if (page) queryParams.append('page', page);
        const resolvedPageSize = pageSize || page_size;
        if (resolvedPageSize) queryParams.append('page_size', resolvedPageSize);

        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/fetch/?${queryParams.toString()}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    create: async (payload) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/create/`,
            {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    update: async (id, payload) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/${id}/update/`,
            {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(payload),
            }
        );
        return handleApiError(response);
    },

    delete: async (id) => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/${id}/delete/`,
            {
                method: 'DELETE',
                headers: getHeaders(),
            }
        );
        return handleApiError(response);
    },

    getHistory: async (id = null) => {
        const url = id
            ? `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/${id}/history/`
            : `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/model-history/`;
        const response = await fetch(url, { headers: getHeaders() });
        return handleApiError(response);
    },

    getModelHistory: async () => {
        const response = await fetch(
            `${API_BASE_URL}/api/employee/employee/company-resignation-policy-settings/model-history/`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};

export default resignationPolicyApi;
