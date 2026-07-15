import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

/**
 * Build request headers for authenticated JSON API calls.
 * (Same shape as accountApi / journalApi.)
 */
const getHeaders = () => {
    const token = secureTokenManager.getToken('access_token');
    return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

/**
 * Normalize API responses and throw on non-2xx.
 */
const handleApiError = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
        throw new Error(error.error || error.detail || 'API request failed');
    }
    return response.json();
};

/** Drop empty/nullish params so we never send `account_id=undefined`. */
const buildQuery = (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    return qs.toString();
};

// ==================== GL / FINANCIAL REPORTING ====================
//
// Backend contract (read-only; see accounting/accounting_movement + reports):
//   - movement endpoints take `company_id` (company reference_id) and `account_id`
//   - branch on `has_children`: parent → movement, leaf → journal-lines
//   - the export endpoint takes `company_reference_id` (NOT company_id) + export_type
//   - responses are keyed dicts → use toArray / Object.values to render

export const reportApi = {
    /**
     * Company list for the report scope. Reuses the shared accounting-utils
     * endpoint already used by Voucher Management ({ companies: [{ id, company_name }] }).
     */
    getCompanies: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/accounting-utils/journal-entries/utils/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Accounts that have children — the valid roots for a movement / trial-balance query.
     * Backend: GET accounting/movement/fetch-accounts/  → { data: [Account…] }
     */
    fetchAccounts: async () => {
        const response = await fetch(`${API_BASE_URL}/api/accounting/movement/fetch-accounts/`, {
            headers: getHeaders(),
        });
        return handleApiError(response);
    },

    /**
     * Opening / period / closing balances for a parent account (+ immediate children).
     * Use for accounts WITH children.
     */
    fetchMovement: async ({ companyId, accountId, startDate, endDate } = {}) => {
        const query = buildQuery({
            company_id: companyId,
            account_id: accountId,
            start_date: startDate,
            end_date: endDate,
        });
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/movement/fetch-accounting-movement/?${query}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Running-balance ledger lines for a LEAF account (no children).
     */
    fetchJournalLines: async ({ companyId, accountId, startDate, endDate } = {}) => {
        const query = buildQuery({
            company_id: companyId,
            account_id: accountId,
            start_date: startDate,
            end_date: endDate,
        });
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/movement/fetch-accounting-movement-journal-lines/?${query}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Full voucher view (lines + amount-in-words) for a single journal entry.
     */
    fetchJournalEntry: async ({ companyId, journalEntryId, startDate, endDate } = {}) => {
        const query = buildQuery({
            company_id: companyId,
            journal_entry_id: journalEntryId,
            start_date: startDate,
            end_date: endDate,
        });
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/movement/fetch-accounting-movement-journal-entry/?${query}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    /**
     * Export the movement report as a PDF blob.
     * NOTE: the export endpoint reads `company_reference_id` (not `company_id`)
     * and requires `start_date`. Fetched with auth headers (cannot window.open the
     * URL directly — it would lose the Bearer token), then opened as an object URL.
     */
    exportMovement: async ({ companyId, accountId, startDate, endDate, exportType = 'pdf' } = {}) => {
        const query = buildQuery({
            company_reference_id: companyId,
            account_id: accountId,
            start_date: startDate,
            end_date: endDate,
            export_type: exportType,
        });
        const response = await fetch(
            `${API_BASE_URL}/api/accounting/report/movement/export-accounting-movement/?${query}`,
            { headers: getHeaders() }
        );
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Failed to export report' }));
            throw new Error(error.error || error.detail || 'Failed to export report');
        }
        return response.blob();
    },
};

// ==================== PAYABLES (AP / VAT / AIT / GR-IR) ====================
//
// Procurement→accounting integration reports. Backend:
//   /api/procurement/reports/payables-report/{ap-aging|gr-ir|vat|ait}/
// All honour the ?company= selector (scoped company snapshot id).

export const payablesReportApi = {
    apAging: async ({ company, asOf, supplier } = {}) => {
        const query = buildQuery({ company, as_of: asOf, supplier });
        const response = await fetch(
            `${API_BASE_URL}/api/procurement/reports/payables-report/ap-aging/?${query}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    grIr: async ({ company, supplier } = {}) => {
        const query = buildQuery({ company, supplier });
        const response = await fetch(
            `${API_BASE_URL}/api/procurement/reports/payables-report/gr-ir/?${query}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    vat: async ({ company, dateFrom, dateTo, supplier } = {}) => {
        const query = buildQuery({ company, date_from: dateFrom, date_to: dateTo, supplier });
        const response = await fetch(
            `${API_BASE_URL}/api/procurement/reports/payables-report/vat/?${query}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },

    ait: async ({ company, dateFrom, dateTo, supplier } = {}) => {
        const query = buildQuery({ company, date_from: dateFrom, date_to: dateTo, supplier });
        const response = await fetch(
            `${API_BASE_URL}/api/procurement/reports/payables-report/ait/?${query}`,
            { headers: getHeaders() }
        );
        return handleApiError(response);
    },
};
