import { ERP_BASE_URL } from '@/components/BaseURL';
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
const post = (url, body) => fetch(url, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body || {}) }).then(handleApiError);

export const cashApi = {
    lookups: {
        companies: () => get(`${ACC}/accounting-utils/journal-entries/utils/`),
        bankAccounts: (company) => get(`${ACC}/bank-account/fetch/?${buildQuery({ company, company_id: company, status: 'ACTIVE', page_size: 200 })}`),
    },
    bankPosition: (bankAccount, asOf) => get(`${ACC}/cash-management/bank-position/?${buildQuery({ bank_account: bankAccount, as_of: asOf })}`),
    companyPosition: (company, asOf) => get(`${ACC}/cash-management/company-position/?${buildQuery({ company, as_of: asOf })}`),
    groupPosition: (companies, asOf) => get(`${ACC}/cash-management/group-position/?${buildQuery({ companies, as_of: asOf })}`),
    concentration: (company, asOf) => get(`${ACC}/cash-management/concentration/?${buildQuery({ company, as_of: asOf })}`),
    restrict: (data) => post(`${ACC}/cash-management/restrict/`, data),
    releaseRestriction: (id) => post(`${ACC}/cash-management/${id}/release-restriction/`),
};
