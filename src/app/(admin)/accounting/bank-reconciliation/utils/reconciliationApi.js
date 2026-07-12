import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const ACC = `${ERP_BASE_URL}/api/accounting`;

const authHeader = () => ({ Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` });
const jsonHeaders = () => ({
 ...authHeader(),
'Content-Type': 'application/json' 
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

const get = (url) => fetch(url, { headers: jsonHeaders() }).then(handleApiError);
const post = (url, body) => fetch(url, {
 method: 'POST',
headers: jsonHeaders(),
body: JSON.stringify(body || {}) 
}).then(handleApiError);

// Fetch a binary export and trigger a browser download (PDF / XLSX).
const download = async (url, filename) => {
    const res = await fetch(url, { headers: authHeader() });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || err.detail || 'Export failed');
    }
    const blob = await res.blob();
    const href = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(href);
};

export const reconciliationApi = {
    lookups: {
        utils: (companyId = null) => {
            const query = companyId ? `?company_id=${companyId}` : '';
            return get(`${ACC}/reconciliation/utils/${query}`);
        },
    },

    statements: {
        // multipart upload — DO NOT set Content-Type (browser adds the boundary)
        import: (fields, file) => {
            const fd = new FormData();
            Object.entries(fields).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') fd.append(k, v); });
            fd.append('file', file);
            return fetch(`${ACC}/reconciliation/import-statement/`, {
 method: 'POST',
headers: authHeader(),
body: fd 
}).then(handleApiError);
        },
        fetch: ({ companyId, bankAccount, status, page, pageSize } = {}) =>
            get(`${ACC}/reconciliation/fetch-statements/?${buildQuery({
 company_id: companyId,
bank_account: bankAccount,
status,
page,
page_size: pageSize 
})}`),
        get: (id) => get(`${ACC}/reconciliation/${id}/get-statement/`),
        autoMatch: (id) => post(`${ACC}/reconciliation/${id}/auto-match/`),
        export: (id, format = 'pdf') =>
            download(`${ACC}/reconciliation/${id}/export-statement/?${buildQuery({ format })}`,
                `reconciliation_${id}.${format === 'xlsx' ? 'xlsx' : 'pdf'}`),
    },

    matching: {
        suggest: (statementLine) => get(`${ACC}/reconciliation/suggest-matches/?${buildQuery({ statement_line: statementLine })}`),
        manualMatch: (statement_line, journal_line) => post(`${ACC}/reconciliation/manual-match/`, {
 statement_line,
journal_line 
}),
        unmatch: (statement_line) => post(`${ACC}/reconciliation/unmatch/`, { statement_line }),
        createAdjustment: (payload) => post(`${ACC}/reconciliation/create-adjustment/`, payload),
        suggestSplit: (statementLine, maxTerms = 4) =>
            get(`${ACC}/reconciliation/suggest-split/?${buildQuery({
 statement_line: statementLine,
max_terms: maxTerms 
})}`),
        splitMatch: (statement_line, journal_lines) =>
            post(`${ACC}/reconciliation/split-match/`, {
 statement_line,
journal_lines 
}),
        suggestGroup: (statementLine, maxTerms = 4) =>
            get(`${ACC}/reconciliation/suggest-group/?${buildQuery({
 statement_line: statementLine,
max_terms: maxTerms 
})}`),
        groupMatch: (statement_lines, journal_line) =>
            post(`${ACC}/reconciliation/group-match/`, {
 statement_lines,
journal_line 
}),
    },

    recons: {
        fetch: ({ companyId, bankAccount, status, page, pageSize } = {}) =>
            get(`${ACC}/reconciliation/fetch/?${buildQuery({
 company_id: companyId,
bank_account: bankAccount,
status,
page,
page_size: pageSize 
})}`),
        close: (id) => post(`${ACC}/reconciliation/${id}/close/`),
        reopen: (id) => post(`${ACC}/reconciliation/${id}/reopen/`),
    },

    // file-less manual reconciliation — tick GL vouchers straight from the cash book
    manual: {
        loadVouchers: ({ companyId, bankAccount, fromDate, toDate, pendingOnly, page, pageSize } = {}) =>
            get(`${ACC}/reconciliation/load-vouchers/?${buildQuery({
                company_id: companyId,
                bank_account: bankAccount,
                from_date: fromDate,
                to_date: toDate,
                pending_only: pendingOnly ? '1' : '',
                page,
                page_size: pageSize,
            })}`),
        reconcile: (bankAccount, items) =>
            post(`${ACC}/reconciliation/reconcile-vouchers/`, {
 bank_account: bankAccount,
items 
}),
        unreconcile: (bankAccount, journalLines) =>
            post(`${ACC}/reconciliation/unreconcile-vouchers/`, {
 bank_account: bankAccount,
journal_lines: journalLines 
}),
    },
};

export const VOUCHER_STATUS_COLORS = {
 NEW: 'info',
PENDING: 'warning',
RECONCILED: 'success' 
};

export const STATEMENT_STATUSES = [
    {
 value: 'IMPORTED',
label: 'Imported' 
},
    {
 value: 'IN_PROGRESS',
label: 'In Progress' 
},
    {
 value: 'RECONCILED',
label: 'Reconciled' 
},
];

export const STATEMENT_STATUS_COLORS = {
 IMPORTED: 'secondary',
IN_PROGRESS: 'primary',
RECONCILED: 'success' 
};

export const LINE_MATCH_COLORS = {
 UNMATCHED: 'secondary',
MATCHED: 'success',
PARTIAL: 'warning',
EXCEPTION: 'danger',
IGNORED: 'light' 
};

export const RECON_STATUS_COLORS = {
    PENDING: 'secondary',
PARTIALLY_MATCHED: 'warning',
MATCHED: 'info',
EXCEPTION: 'danger',
CLOSED: 'success',
};

export const SOURCE_FORMATS = [
    {
 value: 'CSV',
label: 'CSV' 
},
    {
 value: 'EXCEL',
label: 'Excel' 
},
    {
 value: 'MT940',
label: 'SWIFT MT940' 
},
    {
 value: 'CAMT053',
label: 'ISO 20022 CAMT.053' 
},
    {
 value: 'OFX',
label: 'OFX' 
},
];
