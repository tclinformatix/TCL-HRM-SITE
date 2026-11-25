import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;
const ACC = `${API_BASE_URL}/api/accounting`;

/** Authenticated JSON headers (shared accounting pattern). */
const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

/** Normalize responses; throw a readable error (preserving HTTP status) on non-2xx. */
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

const get = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError);
const post = (url, body) => fetch(url, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body || {}) }).then(handleApiError);

// ====================================================================
// Receipt Management API — a self-contained AR (collection) surface,
// mirroring the Payment (AP) module. Endpoints from
// accounting/receipt_management/views/receipt_viewset.py (mounted at
// /api/accounting/receipt/). Receipt approval is maker-checker driven by
// ReceiptService (submitter must differ from approver) — NOT the dynamic
// signatory engine used by payments — so approve/reject are plain actions.
// ====================================================================
export const receiptApi = {
    // ---- Receipts -----------------------------------------------------
    receipts: {
        fetch: ({ company, status, receiptType, bankAccount, dateFrom, dateTo, page, pageSize } = {}) =>
            get(`${ACC}/receipt/fetch/?${buildQuery({
                company,
status,
receipt_type: receiptType,
bank_account: bankAccount,
                date_from: dateFrom,
date_to: dateTo,
page,
page_size: pageSize,
            })}`),
        get: (id) => get(`${ACC}/receipt/${id}/get/`),
        create: (data) => post(`${ACC}/receipt/create/`, data),

        // add a single allocation to a DRAFT/SUBMITTED receipt
        allocate: (id, data) => post(`${ACC}/receipt/${id}/allocate/`, data),

        // lifecycle transitions
        submit: (id) => post(`${ACC}/receipt/${id}/submit/`),
        approve: (id) => post(`${ACC}/receipt/${id}/approve/`),          // maker-checker
        post: (id) => post(`${ACC}/receipt/${id}/post/`),
        reject: (id, rejection_reason) => post(`${ACC}/receipt/${id}/reject/`, { rejection_reason }),
        cancel: (id, reason) => post(`${ACC}/receipt/${id}/cancel/`, { reason }),
        reverse: (id, { reversal_date, reason } = {}) =>
            post(`${ACC}/receipt/${id}/reverse/`, { reversal_date, reason }),

        // audit history (record-level when id is set, model-level otherwise)
        getHistory: (id = null) =>
            get(id ? `${ACC}/receipt/${id}/get-history/` : `${ACC}/receipt/get-model-history/`),
    },

    // ---- Lookups (dropdown sources) — same accounting endpoints paymentApi uses
    lookups: {
        companies: () => get(`${ACC}/accounting-utils/journal-entries/utils/`),
        bankAccounts: (company) => get(`${ACC}/bank-account/fetch/?${buildQuery({ company, company_id: company, status: 'ACTIVE', page_size: 200 })}`),
        // Flat, searchable {id, label} lists (the same lookups the payment form uses).
        accounts: (company, search) => get(`${ACC}/payment/lookups/accounts/?${buildQuery({ company_id: company, search })}`),
        costCenters: (company, search) => get(`${ACC}/payment/lookups/cost-centers/?${buildQuery({ company_id: company, search })}`),
        subsidiaryEntities: (company) => get(`${ACC}/subsidiary-entity/fetch-entities/?${buildQuery({ company_id: company, page_size: 200, is_active: true })}`),
        // Incoming cheques deposited by customers (two-stage cheque receipts).
        cheques: (company) => get(`${ACC}/cheque/fetch/?${buildQuery({ company, direction: 'RECEIVED', page_size: 200 })}`),
    },

    _http: { get, post, buildQuery, getHeaders, ACC, API_BASE_URL },
};
