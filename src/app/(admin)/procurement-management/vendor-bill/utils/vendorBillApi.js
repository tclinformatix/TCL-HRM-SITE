import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;
// vendor_bill router is mounted directly under /api/procurement/ (single `vendor-bill` segment).
const VB = `${API_BASE_URL}/api/procurement`;
const ACC = `${API_BASE_URL}/api/accounting`;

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
    if (response.status === 204 || response.headers.get('content-length') === '0') return null;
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
const put = (url, body) => fetch(url, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(body || {}),
}).then(handleApiError);

// ====================================================================
// Vendor Bill API — the AP *creation* document (three-way match GRN→PO→Bill,
// posts the real Accounts Payable). Endpoints from
// procurement/vendor_bill/views/vendor_bill_views.py (mounted at
// /api/procurement/vendor-bill/). Approval → POSTED runs through the backend
// posting cascade; the frontend exposes submit-approval / reject / reverse.
// ====================================================================
export const vendorBillApi = {
    bills: {
        fetch: ({ status, matchStatus, supplier, purchaseOrder, dateFrom, dateTo, search, page, pageSize } = {}) =>
            get(`${VB}/vendor-bill/fetch/?${buildQuery({
                status,
                match_status: matchStatus,
                supplier,
                purchase_order: purchaseOrder,
                date_from: dateFrom,
                date_to: dateTo,
                search,
                page,
                page_size: pageSize,
            })}`),
        detail: (id) => get(`${VB}/vendor-bill/${id}/detail/`),
        create: (data) => post(`${VB}/vendor-bill/create/`, data),
        update: (id, data) => put(`${VB}/vendor-bill/${id}/update/`, data),
        match: (id) => get(`${VB}/vendor-bill/${id}/match/`),

        // GRN lines available to bill (three-way match source)
        billableGrns: ({ supplier, purchaseOrder } = {}) =>
            get(`${VB}/vendor-bill/billable-grns/?${buildQuery({
                supplier,
                purchase_order: purchaseOrder,
            })}`),
        billableLandedGrns: ({ supplier, purchaseOrder } = {}) =>
            get(`${VB}/vendor-bill/billable-landed-grns/?${buildQuery({
                supplier,
                purchase_order: purchaseOrder,
            })}`),

        // lifecycle
        submitApproval: (id) => post(`${VB}/vendor-bill/${id}/submit-approval/`),
        reject: (id, data) => post(`${VB}/vendor-bill/${id}/reject/`, data),
        reverse: (id, data) => post(`${VB}/vendor-bill/${id}/reverse/`, data),
    },

    lookups: {
        companies: () => get(`${ACC}/accounting-utils/journal-entries/utils/`),
        suppliers: (company) => get(`${API_BASE_URL}/api/supplier-management/supplier/dropdown/?${buildQuery({ company_id: company })}`),
    },

    _http: {
        get,
        post,
        put,
        buildQuery,
        getHeaders,
        VB,
        API_BASE_URL,
    },
};
