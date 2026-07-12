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
const patch = (url, body) => fetch(url, {
 method: 'PATCH',
headers: getHeaders(),
body: JSON.stringify(body || {}) 
}).then(handleApiError);

// ====================================================================
// Cheque Management API — a self-contained module surface.
//   books:   cheque books + leaves
//   cheques: the cheque register + lifecycle transitions
//   slips:   deposit slips
//   lookups: dropdown sources the create form needs
// (a `printing` namespace is appended in chequePrintApi.js)
// ====================================================================
export const chequeApi = {
    // ---- Cheque books -------------------------------------------------
    books: {
        fetch: ({ bank_account, company_id, status, search, page, page_size } = {}) =>
            get(`${ACC}/cheque-book/fetch/?${buildQuery({
 bank_account,
company_id,
status,
search,
page,
page_size 
})}`),
        get: (id) => get(`${ACC}/cheque-book/${id}/get/`),
        leaves: (id) => get(`${ACC}/cheque-book/${id}/leaves/`),
        create: (data) => post(`${ACC}/cheque-book/create/`, data),
        update: (id, data) => patch(`${ACC}/cheque-book/${id}/update/`, data),
        close: (id) => post(`${ACC}/cheque-book/${id}/close/`),
        getHistory: (id) => get(`${ACC}/cheque-book/${id}/get-cheque-book-history/`),
        getModelHistory: () => get(`${ACC}/cheque-book/get-cheque-book-model-history/`),
    },

    // ---- Cheques ------------------------------------------------------
    cheques: {
        fetch: ({ company, company_id, direction, status, bankAccount, bank_account, search, subsidiary_entity, payee_name, drawer_name, page, pageSize } = {}) =>
            get(`${ACC}/cheque/fetch/?${buildQuery({
                company_id: company_id || company,
                direction,
                status,
                bank_account: bank_account || bankAccount,
                search,
                subsidiary_entity,
                payee_name,
                drawer_name,
                page,
                page_size: pageSize
            })}`),
        get: (id) => get(`${ACC}/cheque/${id}/get/`),
        pdcRegister: ({ company, company_id, direction, search, page, pageSize } = {}) =>
            get(`${ACC}/cheque/pdc-register/?${buildQuery({
                company_id: company_id || company,
                direction,
                search,
                page,
                page_size: pageSize
            })}`),
        createIssued: (data) => post(`${ACC}/cheque/create-issued/`, data),
        createReceived: (data) => post(`${ACC}/cheque/create-received/`, data),
        update: (id, data) => patch(`${ACC}/cheque/${id}/update/`, data),

        // outgoing transitions
        issue: (id) => post(`${ACC}/cheque/${id}/issue/`),
        present: (id) => post(`${ACC}/cheque/${id}/present/`),
        postDuePdc: (id) => post(`${ACC}/cheque/${id}/post-due-pdc/`),
        stop: (id, reason) => post(`${ACC}/cheque/${id}/stop/`, { reason }),
        cancel: (id, reason) => post(`${ACC}/cheque/${id}/cancel/`, { reason }),

        // incoming transitions
        deposit: (id) => post(`${ACC}/cheque/${id}/deposit/`),
        receivePost: (id) => post(`${ACC}/cheque/${id}/receive-post/`),

        // shared
        clear: (id, clearDate) => post(`${ACC}/cheque/${id}/clear/`, { clear_date: clearDate }),
        bounce: (id, { reason, note, fee_amount } = {}) =>
            post(`${ACC}/cheque/${id}/bounce/`, {
 reason,
note,
fee_amount 
}),
        getHistory: (id) => get(`${ACC}/cheque/${id}/get-cheque-history/`),
        getModelHistory: () => get(`${ACC}/cheque/get-cheque-model-history/`),
    },

    // ---- Deposit slips ------------------------------------------------
    slips: {
        fetch: ({ company, company_id, page, page_size, search } = {}) =>
            get(`${ACC}/deposit-slip/fetch/?${buildQuery({
                company_id: company_id || company,
                company: company_id || company,
                page,
                page_size,
                search
            })}`),
        get: (id) => get(`${ACC}/deposit-slip/${id}/get/`),
        create: (data) => post(`${ACC}/deposit-slip/create/`, {
 company_id: data?.company || data?.company_id,
company: data?.company || data?.company_id,
...data 
}),
        addCheques: (id, cheques) => post(`${ACC}/deposit-slip/${id}/add-cheques/`, { cheques }),
        getHistory: (id) => get(`${ACC}/deposit-slip/${id}/get-deposit-slip-history/`),
        getModelHistory: () => get(`${ACC}/deposit-slip/get-deposit-slip-model-history/`),
    },

    // ---- Lookups (dropdown sources) -----------------------------------
    lookups: {
        chequeUtils: (params = {}) => get(`${ACC}/cheque/utils/?${buildQuery(params)}`),
        depositSlipUtils: (company) => get(`${ACC}/deposit-slip/utils/?${buildQuery({ company_id: company })}`),
        companies: () => get(`${ACC}/cheque/utils/`),
        bankAccounts: (company) => get(`${ACC}/cheque/utils/?${buildQuery({ company_id: company })}`),
        banks: (company) => get(`${ACC}/bank/utils/?${buildQuery({ company_id: company })}`),
        accounts: (company) => get(`${ACC}/account/get-accounts/?${buildQuery({ company_uuid: company })}`),
        journals: (company) => get(`${ACC}/accounting-utils/journal/utils/?${buildQuery({ company_id: company })}`),
        costCenters: (company) => get(`${ACC}/cost-center/fetch/?${buildQuery({
 company,
is_active: true 
})}`),
        projects: () => get(`${PM}/projects/fetch-projects/`),
        subsidiaryEntities: (company) => get(`${ACC}/subsidiary-entity/fetch-entities/?${buildQuery({
 company_id: company,
page_size: 200,
is_active: true 
})}`),
    },

    // expose helpers for the printing surface to extend
    _http: {
 get,
post,
patch,
buildQuery,
getHeaders,
ACC,
API_BASE_URL 
},
};
