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

export const eftApi = {
    utils: () => get(`${ACC}/eft/utils/`),
    lookups: {
        bankAccounts: (company) => get(`${ACC}/bank-account/fetch/?${buildQuery({ company, company_id: company, status: 'ACTIVE', page_size: 200 })}`),
        payments: (company, status) => get(`${ACC}/payment/fetch/?${buildQuery({ company, status, page_size: 200 })}`),
    },
    fetch: ({ company_id, status, search, page, page_size } = {}) =>
        get(`${ACC}/eft/fetch/?${buildQuery({ company_id, status, search, page, page_size })}`),
    get: (id) => get(`${ACC}/eft/${id}/get/`),
    generate: (data) => post(`${ACC}/eft/generate/`, data),
    transmit: (id) => post(`${ACC}/eft/${id}/transmit/`),
    acknowledge: (id, settlement_ref) => post(`${ACC}/eft/${id}/acknowledge/`, { settlement_ref }),
    settle: (id, settlement_ref) => post(`${ACC}/eft/${id}/settle/`, { settlement_ref }),
    reject: (id, reason) => post(`${ACC}/eft/${id}/reject/`, { reason }),
    getHistory: (id) => get(`${ACC}/eft/${id}/get-eft-history/`),
    getModelHistory: () => get(`${ACC}/eft/get-eft-model-history/`),
};

export const EFT_CHANNELS = [
    { value: 'ACH', label: 'ACH' },
    { value: 'RTGS', label: 'RTGS' },
    { value: 'BEFTN', label: 'BEFTN' },
    { value: 'SWIFT', label: 'SWIFT' },
    { value: 'WIRE', label: 'Wire Transfer' },
];

export const EFT_FORMATS = [
    { value: 'BEFTN_CSV', label: 'BEFTN CSV' },
    { value: 'NACHA', label: 'NACHA (ACH)' },
    { value: 'MT103', label: 'SWIFT MT103' },
];

export const EFT_STATUSES = [
    { value: 'GENERATED', label: 'Generated' },
    { value: 'TRANSMITTED', label: 'Transmitted' },
    { value: 'ACKED', label: 'Acknowledged' },
    { value: 'SETTLED', label: 'Settled' },
    { value: 'REJECTED', label: 'Rejected' },
];

export const EFT_STATUS_COLORS = {
    GENERATED: 'secondary', TRANSMITTED: 'primary', ACKED: 'info', SETTLED: 'success', REJECTED: 'danger',
};

/** Which lifecycle actions apply at each status. */
export const eftActions = (inst) => {
    const out = [];
    if (inst.status === 'GENERATED') out.push({ key: 'transmit', label: 'Transmit', variant: 'primary', icon: 'solar:upload-broken' });
    if (inst.status === 'TRANSMITTED') out.push({ key: 'acknowledge', label: 'Acknowledge', variant: 'info', icon: 'solar:check-read-broken', needs: 'ref' });
    if (['TRANSMITTED', 'ACKED'].includes(inst.status)) out.push({ key: 'settle', label: 'Settle', variant: 'success', icon: 'solar:money-bag-broken', needs: 'ref' });
    if (['GENERATED', 'TRANSMITTED', 'ACKED'].includes(inst.status)) out.push({ key: 'reject', label: 'Reject', variant: 'soft-danger', icon: 'solar:close-circle-broken', needs: 'reason' });
    return out;
};
