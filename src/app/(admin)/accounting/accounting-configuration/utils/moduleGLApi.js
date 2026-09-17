import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;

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
    return response.json();
};

// NOTE: The hub's Procurement GL wiring now uses the company-scoped
// `procurement-accounting-config` module API (see ProcurementConfigPanel), not the
// old session-scoped `/api/procurement/accounting-config/` endpoint.

// ---- Treasury config: company scoped via ?company= ----
export const treasuryConfigApi = {
    get: async (companyId) => {
        const res = await fetch(`${API_BASE_URL}/api/accounting/treasury-config/get/?company=${companyId}`, {
            headers: getHeaders(),
        });
        return handleApiError(res);
    },
    create: async (data) => {
        const res = await fetch(`${API_BASE_URL}/api/accounting/treasury-config/create/`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(res);
    },
    update: async (id, data) => {
        const res = await fetch(`${API_BASE_URL}/api/accounting/treasury-config/${id}/update/`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(res);
    },
};

// ---- Asset Category GL configs (per category): company scoped via ?company= ----
export const assetGLConfigApi = {
    getConfigs: async (companyId, search = '') => {
        const params = new URLSearchParams();
        if (companyId) params.set('company', companyId);
        if (search) params.set('search', search);
        const q = params.toString() ? `?${params.toString()}` : '';
        const res = await fetch(`${API_BASE_URL}/api/accounting/gl-config/fetch-configs/${q}`, { headers: getHeaders() });
        return handleApiError(res);
    },
    create: async (data, companyId) => {
        const q = companyId ? `?company=${companyId}` : '';
        const res = await fetch(`${API_BASE_URL}/api/accounting/gl-config/create-config/${q}`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ ...data, company: companyId }),
        });
        return handleApiError(res);
    },
    update: async (id, data, companyId) => {
        const q = companyId ? `?company=${companyId}` : '';
        const res = await fetch(`${API_BASE_URL}/api/accounting/gl-config/${id}/update-config/${q}`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(data),
        });
        return handleApiError(res);
    },
};

// Field groups for the Treasury config form (model field name → label)
export const TREASURY_FIELD_GROUPS = [
    {
        title: 'Journals',
        type: 'journal',
        fields: [
            ['bank_journal', 'Bank Journal'],
            ['payment_journal', 'Payment Journal'],
            ['receipt_journal', 'Receipt Journal'],
        ],
    },
    {
        title: 'P&L / Clearing Accounts',
        type: 'account',
        fields: [
            ['bank_charge_expense', 'Bank Charge Expense'],
            ['interest_income', 'Interest Income'],
            ['interest_expense', 'Interest Expense'],
            ['cash_in_transit', 'Cash in Transit (transfers)'],
            ['round_off', 'Round-off'],
        ],
    },
    {
        title: 'FX Gain / Loss',
        type: 'account',
        fields: [
            ['fx_realized_gain', 'FX Realized Gain'],
            ['fx_realized_loss', 'FX Realized Loss'],
            ['fx_unrealized_gain', 'FX Unrealized Gain'],
            ['fx_unrealized_loss', 'FX Unrealized Loss'],
        ],
    },
    {
        title: 'Control Accounts',
        type: 'account',
        fields: [
            ['default_ar_control', 'AR Control'],
            ['default_ap_control', 'AP Control'],
            ['customer_advance_account', 'Customer Advance'],
            ['security_deposit_account', 'Security Deposit'],
        ],
    },
    {
        title: 'Cheque Clearing',
        type: 'account',
        // Outgoing cheques use the direct method (Bank credited at issue; outstanding cheques
        // are a bank-reconciliation item, not a GL account) — so no Outstanding Cheques account
        // here. Incoming cheques still use "Cheques in Hand" (a real undeposited-instrument asset).
        fields: [
            ['cheques_in_hand_account', 'Cheques in Hand (asset)'],
            ['cheque_bounce_fee_expense', 'Cheque Bounce Fee Expense'],
        ],
    },
    {
        title: 'Default Analysis Dimension',
        type: 'cost_center',
        // Every JournalLine requires a cost center. Postings that have none of their own to
        // tag — a consolidated payroll disbursement credit, a bank charge, a round-off — fall
        // back to this one. Without it those postings fail outright with "No cost center
        // available" rather than silently miscoding to whichever center happens to load first.
        fields: [
            ['default_cost_center', 'Default Cost Center'],
        ],
    },
];

// Asset GL config account fields (model field name → [label, required])
export const ASSET_GL_FIELDS = [
    ['asset_account', 'Asset / PPE Account', true],
    ['accumulated_depreciation_account', 'Accumulated Depreciation', false],
    ['depreciation_expense_account', 'Depreciation Expense', false],
    ['impairment_loss_account', 'Impairment Loss', false],
    ['gain_on_disposal_account', 'Gain on Disposal', false],
    ['loss_on_disposal_account', 'Loss on Disposal', false],
    ['revaluation_surplus_account', 'Revaluation Surplus', false],
];