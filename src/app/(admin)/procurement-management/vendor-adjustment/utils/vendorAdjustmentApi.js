import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

// vendor_advance router is mounted directly under /api/procurement/.
const P = `${ERP_BASE_URL}/api/procurement`;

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
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    return qs.toString();
};

const get = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError);
const post = (url, body) => fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body || {}),
}).then(handleApiError);

// ====================================================================
// Vendor Adjustment API — uses a supplier's advances / AP credits against their posted bills
// (maker-checker: DRAFT → SUBMITTED → APPROVED → POSTED → REVERSED). Every lookup here is gated
// by the vendor-adjustment permission so an adjustments user never needs payment rights.
// ====================================================================
export const vendorAdjustmentApi = {
    adjustments: {
        fetch: ({ company, supplier, status, bill, dateFrom, dateTo, page, pageSize } = {}) =>
            get(`${P}/vendor-adjustment/fetch/?${buildQuery({
                company, supplier, status, bill, date_from: dateFrom, date_to: dateTo, page, page_size: pageSize,
            })}`),
        detail: (id) => get(`${P}/vendor-adjustment/${id}/detail/`),
        create: (data) => post(`${P}/vendor-adjustment/create/`, data),
        update: (id, data) => post(`${P}/vendor-adjustment/${id}/update/`, data),
        submit: (id) => post(`${P}/vendor-adjustment/${id}/submit/`),
        approve: (id) => post(`${P}/vendor-adjustment/${id}/approve/`),
        reject: (id, reason) => post(`${P}/vendor-adjustment/${id}/reject/`, { rejection_reason: reason }),
        cancel: (id, reason) => post(`${P}/vendor-adjustment/${id}/cancel/`, { reason }),
        post: (id) => post(`${P}/vendor-adjustment/${id}/post/`),
        reverse: (id, { reversal_date, reason } = {}) =>
            post(`${P}/vendor-adjustment/${id}/reverse/`, { reversal_date, reason }),
        suggest: (billId) => get(`${P}/vendor-adjustment/suggest/?${buildQuery({ bill: billId })}`),
        getHistory: (id) => get(`${P}/vendor-adjustment/${id}/get-history/`),
    },
    lookups: {
        companies: () => get(`${P}/vendor-adjustment/lookups/companies/`),
        suppliers: (company, search) =>
            get(`${P}/vendor-adjustment/lookups/suppliers/?${buildQuery({ company_id: company, search })}`),
        openBills: (supplier, excludeAdjustment) =>
            get(`${P}/vendor-adjustment/lookups/open-bills/?${buildQuery({ supplier, exclude_adjustment: excludeAdjustment })}`),
        openCredits: (supplier, excludeAdjustment) =>
            get(`${P}/vendor-adjustment/lookups/open-credits/?${buildQuery({ supplier, exclude_adjustment: excludeAdjustment })}`),
    },
};

export const ADJUSTMENT_STATUSES = [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'SUBMITTED', label: 'Submitted' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'POSTED', label: 'Posted' },
    { value: 'REVERSED', label: 'Reversed' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'CANCELLED', label: 'Cancelled' },
];

export const ADJUSTMENT_STATUS_COLORS = {
    DRAFT: 'secondary',
SUBMITTED: 'warning',
APPROVED: 'info',
POSTED: 'success',
    REVERSED: 'dark',
REJECTED: 'danger',
CANCELLED: 'secondary',
};
