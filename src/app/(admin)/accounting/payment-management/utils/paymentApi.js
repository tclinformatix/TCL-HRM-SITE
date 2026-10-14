import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;
const ACC = `${API_BASE_URL}/api/accounting`;
const LOOKUPS = `${ACC}/payment/lookups`;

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
//   payments: the payment register + lifecycle transitions + audit history
//   payables: open purchase payables to allocate against (with source trace)
//   lookups:  MODULE-OWNED dropdown sources (gated by payment-management, so a
//             payment-only user never 403s on another feature's list endpoint).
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
        // DRAFT only; `allocations`, when sent, replaces the whole set.
        update: (id, data) => post(`${ACC}/payment/${id}/update/`, data),

        // lifecycle transitions (approve/reject are signatory-driven — not exposed here)
        submit: (id) => post(`${ACC}/payment/${id}/submit/`),
        release: (id) => post(`${ACC}/payment/${id}/release/`),
        post: (id) => post(`${ACC}/payment/${id}/post/`),
        cancel: (id, reason) => post(`${ACC}/payment/${id}/cancel/`, { reason }),
        reverse: (id, { reversal_date, reason } = {}) =>
            post(`${ACC}/payment/${id}/reverse/`, {
 reversal_date,
reason 
}),

        // audit history (record-level when id is set, model-level otherwise)
        getHistory: (id = null) =>
            get(id ? `${ACC}/payment/${id}/get-history/` : `${ACC}/payment/get-model-history/`),
    },

    // ---- Open payables (settlement targets) ---------------------------
    payables: {
        // Oldest first; each row carries `reserved` / `reserved_by` (other in-flight payments)
        // and `available`. Pass excludePayment when editing a draft so it doesn't reserve against itself.
        open: ({ supplier, company, excludePayment } = {}) =>
            get(`${ACC}/payment/fetch-open-payables/?${buildQuery({
 supplier,
company,
exclude_payment: excludePayment,
})}`),
    },

    // ---- Vendor settlement (oldest-first planning + where the vendor stands) ----
    settlement: {
        // Read-only proposal: { allocations, skipped, bills (waterfall rows), allocated, leftover }.
        preview: ({ company, supplier, amount, projects, purchaseOrders, includeBills, excludeBills, skipBills, pinned, excludePayment } = {}) =>
            post(`${ACC}/payment/allocation-preview/`, {
                company,
                supplier,
                amount,
                projects: projects?.length ? projects : undefined,
                purchase_orders: purchaseOrders?.length ? purchaseOrders : undefined,
                include_bills: includeBills?.length ? includeBills : undefined,
                exclude_bills: excludeBills?.length ? excludeBills : undefined,
                skip_bills: skipBills?.length ? skipBills : undefined,
                pinned: pinned && Object.keys(pinned).length ? pinned : undefined,
                exclude_payment: excludePayment,
            }),
        vendorPosition: ({ company, supplier } = {}) =>
            get(`${ACC}/payment/vendor-position/?${buildQuery({
 company,
supplier
})}`),
    },

    // ---- Lookups (module-owned dropdown sources) ----------------------
    // Each returns { results: [{ id, label, ... }] }, company-scoped + type-ahead `search`.
    lookups: {
        companies: (search) => get(`${LOOKUPS}/companies/?${buildQuery({ search })}`),
        bankAccounts: (company, search) => get(`${LOOKUPS}/bank-accounts/?${buildQuery({
 company_id: company,
search 
})}`),
        suppliers: (company, search) => get(`${LOOKUPS}/suppliers/?${buildQuery({
 company_id: company,
search 
})}`),
        accounts: (company, search) => get(`${LOOKUPS}/accounts/?${buildQuery({
 company_id: company,
search 
})}`),
        costCenters: (company, search) => get(`${LOOKUPS}/cost-centers/?${buildQuery({
 company_id: company,
search 
})}`),
        cheques: (company, { bankAccount, search } = {}) =>
            get(`${LOOKUPS}/cheques/?${buildQuery({
 company_id: company,
bank_account: bankAccount,
search
})}`),
        chequeBooks: (company, bankAccount, search) =>
            get(`${LOOKUPS}/cheque-books/?${buildQuery({
 company_id: company,
bank_account: bankAccount,
search
})}`),
        // The supplier's live POs, each with `headroom` (value not yet billed or advanced).
        purchaseOrders: (company, supplier, search, excludePayment) => get(`${LOOKUPS}/purchase-orders/?${buildQuery({
 company_id: company,
supplier,
search,
exclude_payment: excludePayment,
})}`),
        // Employees of the company — the payee of an EMPLOYEE payment (an advance
        // for a cash purchase, or the reimbursement afterwards).
        employees: (company, search) => get(`${LOOKUPS}/employees/?${buildQuery({
 company_id: company,
search
})}`),
        // The buyer's employee-settled purchases, for the optional PO link.
        employeePurchaseOrders: (company, employee, search) => get(`${LOOKUPS}/employee-purchase-orders/?${buildQuery({
 company_id: company,
employee,
search
})}`),
        // Not a list: the running balance on the employee purchase account. A debit
        // balance means the employee holds company money; a credit balance means
        // the company owes them.
        employeeBalance: (company, employee) => get(`${LOOKUPS}/employee-balance/?${buildQuery({
 company_id: company,
employee
})}`),
        projects: (company, search) => get(`${LOOKUPS}/projects/?${buildQuery({
 company_id: company,
search
})}`),
    },
};
