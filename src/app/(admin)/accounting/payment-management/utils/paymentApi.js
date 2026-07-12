import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;
const ACC = `${API_BASE_URL}/api/accounting`;
const PM = `${API_BASE_URL}/api/project-management`;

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
const post = (url, body) => fetch(url, {
 method: 'POST',
headers: getHeaders(),
body: JSON.stringify(body || {}) 
}).then(handleApiError);

// ====================================================================
// Payment Management API — a self-contained AP module surface.
//   payments: the payment register + maker/submit + lifecycle transitions
//   payables: open purchase payables to allocate against (with source trace)
//   lookups:  dropdown sources the create form needs
// Signatory approval (SUBMITTED -> APPROVED) is driven by the shared
// SignatoryCard via `@/utils/erpSignatoryApi`, not from here.
// ====================================================================
export const paymentApi = {
    // ---- Payments -----------------------------------------------------
    payments: {
        fetch: ({ company, status, paymentType, supplier, bankAccount, dateFrom, dateTo, page, pageSize } = {}) =>
            get(`${ACC}/payment/fetch/?${buildQuery({
                company,
status,
payment_type: paymentType,
supplier,
bank_account: bankAccount,
                date_from: dateFrom,
date_to: dateTo,
page,
page_size: pageSize,
            })}`),
        get: (id) => get(`${ACC}/payment/${id}/get/`),
        create: (data) => post(`${ACC}/payment/create/`, data),

        // lifecycle transitions
        submit: (id) => post(`${ACC}/payment/${id}/submit/`),
        approve: (id) => post(`${ACC}/payment/${id}/approve/`),          // maker-checker fallback only
        release: (id) => post(`${ACC}/payment/${id}/release/`),
        post: (id) => post(`${ACC}/payment/${id}/post/`),
        reject: (id, rejection_reason) => post(`${ACC}/payment/${id}/reject/`, { rejection_reason }),
        cancel: (id, reason) => post(`${ACC}/payment/${id}/cancel/`, { reason }),
        reverse: (id, { reversal_date, reason } = {}) =>
            post(`${ACC}/payment/${id}/reverse/`, {
 reversal_date,
reason 
}),
    },

    // ---- Open payables (settlement targets) ---------------------------
    payables: {
        open: ({ supplier, company } = {}) =>
            get(`${ACC}/payment/fetch-open-payables/?${buildQuery({
 supplier,
company 
})}`),
    },

    // ---- Lookups (dropdown sources) -----------------------------------
    lookups: {
        companies: () => get(`${ACC}/accounting-utils/journal-entries/utils/`),
        // bank endpoints require company_id; send both keys to be safe across the bank viewsets
        bankAccounts: (company) => get(`${ACC}/bank-account/fetch/?${buildQuery({
 company,
company_id: company,
status: 'ACTIVE',
page_size: 200 
})}`),
        accounts: (company) => get(`${ACC}/account/get-accounts/?${buildQuery({ company_uuid: company })}`),
        costCenters: (company) => get(`${ACC}/cost-center/fetch/?${buildQuery({
 company,
is_active: true 
})}`),
        // Supplier master dropdown → [{ id, supplier_name }] scoped to the selected company.
        suppliers: (company) => get(`${API_BASE_URL}/api/supplier-management/supplier/dropdown/?${buildQuery({ company_id: company })}`),
        subsidiaryEntities: (company) => get(`${ACC}/subsidiary-entity/fetch-entities/?${buildQuery({
 company_id: company,
page_size: 200,
is_active: true 
})}`),
        cheques: (company) => get(`${ACC}/cheque/fetch/?${buildQuery({
 company,
direction: 'ISSUED',
page_size: 200 
})}`),
        projects: () => get(`${PM}/projects/fetch-projects/`),
    },

    _http: {
 get,
post,
buildQuery,
getHeaders,
ACC,
API_BASE_URL 
},
};
