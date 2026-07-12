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
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    return qs.toString();
};

/** Fetch a PDF as a blob (auth required); throws a readable error on failure. */
const fetchPdf = async (url, { method = 'GET', body } = {}) => {
    const res = await fetch(url, {
        method,
        headers: {
 Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
...(body ? { 'Content-Type': 'application/json' } : {}) 
},
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
        // error responses are JSON even on a PDF endpoint
        const err = await res.json().catch(() => ({ error: 'Print failed' }));
        const e = new Error(err.error || err.detail || 'Print failed');
        e.status = res.status;
        throw e;
    }
    return res.blob();
};

/** Open a PDF blob in a new tab and trigger the browser print dialog. */
export const openPdfBlob = (blob) => {
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if (w) {
        w.addEventListener('load', () => { try { w.focus(); w.print(); } catch { /* ignore */ } });
    }
    // Revoke a little later so the new tab has time to load.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
};

export const chequePrintApi = {
    templates: {
        fetch: ({ company, bank, page, page_size, search } = {}) => fetch(`${ACC}/cheque-print-template/fetch/?${buildQuery({
 company,
company_id: company,
bank,
page,
page_size,
search 
})}`, { headers: getHeaders() }).then(handleApiError),
        get: (id, company) => fetch(`${ACC}/cheque-print-template/${id}/get/?${buildQuery({
 company,
company_id: company 
})}`, { headers: getHeaders() }).then(handleApiError),
        create: (data, company) => fetch(`${ACC}/cheque-print-template/create/?${buildQuery({
 company,
company_id: company 
})}`, {
 method: 'POST',
headers: getHeaders(),
body: JSON.stringify(data) 
}).then(handleApiError),
        update: (id, data, company) => fetch(`${ACC}/cheque-print-template/${id}/update/?${buildQuery({
 company,
company_id: company 
})}`, {
 method: 'PATCH',
headers: getHeaders(),
body: JSON.stringify(data) 
}).then(handleApiError),
        delete: (id, company) => fetch(`${ACC}/cheque-print-template/${id}/delete/?${buildQuery({
 company,
company_id: company 
})}`, {
 method: 'DELETE',
headers: getHeaders() 
}).then(handleApiError),
        setDefault: (id, company) => fetch(`${ACC}/cheque-print-template/${id}/set-default/?${buildQuery({
 company,
company_id: company 
})}`, {
 method: 'POST',
headers: getHeaders() 
}).then(handleApiError),
        testPrint: (id, company) => fetchPdf(`${ACC}/cheque-print-template/${id}/test-print/?${buildQuery({
 company,
company_id: company 
})}`),
    },
    cheque: {
        preview: (chequeId, template) => fetch(`${ACC}/cheque/${chequeId}/print-preview/?${buildQuery({ template })}`, { headers: getHeaders() }).then(handleApiError),
        print: (chequeId, template) => fetchPdf(`${ACC}/cheque/${chequeId}/print/?${buildQuery({ template })}`),
        reprint: (chequeId, { reason, template }) => fetchPdf(`${ACC}/cheque/${chequeId}/reprint/`, {
 method: 'POST',
body: {
 reason,
template 
} 
}),
        printLog: (chequeId) => fetch(`${ACC}/cheque/${chequeId}/print-log/`, { headers: getHeaders() }).then(handleApiError),
    },
};

/** Field keys + labels mirrored from the backend DEFAULT_CHEQUE_FIELDS. */
export const PRINT_FIELD_LABELS = {
    date: 'Date',
    payee_name: 'Payee / Drawer name',
    amount_words_line1: 'Amount in words (line 1)',
    amount_words_line2: 'Amount in words (line 2)',
    amount_figures: 'Amount in figures',
    ac_payee_crossing: 'A/C payee crossing',
    signatory: 'Signatory',
    memo: 'Memo',
};
