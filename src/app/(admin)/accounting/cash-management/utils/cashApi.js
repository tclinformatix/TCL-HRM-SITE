import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const ACC = `${ERP_BASE_URL}/api/accounting`;

const getHeaders = () => ({
    Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
    'Content-Type': 'application/json',
});

const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        const err = new Error(error.error || error.detail || 'API request failed');
        err.status = response.status;
        throw err;
    }
    return response.json();
};

const buildQuery = (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') qs.append(k, v); });
    return qs.toString();
};

const get = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError);
const post = (url, body) => fetch(url, {
 method: 'POST',
headers: getHeaders(),
body: JSON.stringify(body || {}) 
}).then(handleApiError);

export const cashApi = {
    utils: (companyId) => get(`${ACC}/cash-management/utils/${companyId ? `?company_id=${companyId}` : ''}`),
    companyPosition: (params) => get(`${ACC}/cash-management/company-position/?${buildQuery(params)}`),
    restrict: (data) => post(`${ACC}/cash-management/restrict/`, data),
    getHistory: (id) => get(`${ACC}/cash-management/${id}/get-cash-history/`),
    getModelHistory: () => get(`${ACC}/cash-management/get-cash-model-history/`),
};
