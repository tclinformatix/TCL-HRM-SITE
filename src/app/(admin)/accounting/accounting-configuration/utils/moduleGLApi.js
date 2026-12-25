import { erpHttp, normalizeParams } from '@/core';

// NOTE: The hub's Procurement GL wiring uses the company-scoped
// `procurement-accounting-config` module API (see ProcurementConfigPanel).

// ---- Treasury config: company scoped via ?company= ----
const TREASURY_UTILS_URL = '/api/accounting/accounting-utils/accounting-configuration/treasury-config/utils/';
export const treasuryConfigApi = {
  getUtils: (params = {}) =>
    erpHttp.get(TREASURY_UTILS_URL, { params: normalizeParams(params) }),
  getGlAccounts: (companyId, search = '', page = 1) =>
    erpHttp.get(TREASURY_UTILS_URL, {
      params: normalizeParams({
        gl_accounts: 'true',
        company_id: companyId,
        ...(search ? { gl_accounts_search: search } : {}),
        ...(page && page > 1 ? { gl_accounts_page: page } : {}),
      }),
    }),
  getJournals: (companyId, search = '', page = 1) =>
    erpHttp.get(TREASURY_UTILS_URL, {
      params: normalizeParams({
        journals: 'true',
        company_id: companyId,
        ...(search ? { journals_search: search } : {}),
        ...(page && page > 1 ? { journals_page: page } : {}),
      }),
    }),
  getCostCenters: (companyId, search = '', page = 1) =>
    erpHttp.get(TREASURY_UTILS_URL, {
      params: normalizeParams({
        cost_centers: 'true',
        company_id: companyId,
        ...(search ? { cost_centers_search: search } : {}),
        ...(page && page > 1 ? { cost_centers_page: page } : {}),
      }),
    }),
  get: (companyId) =>
    erpHttp.get('/api/accounting/treasury-config/get/', {
      params: normalizeParams({ company: companyId }),
    }),
  create: (data) => erpHttp.post('/api/accounting/treasury-config/create/', data),
  update: (id, data) => erpHttp.put(`/api/accounting/treasury-config/${id}/update/`, data),
};

// ---- Asset Category GL configs (per category): company scoped via ?company= ----
const GL_CONFIG_UTILS_URL = '/api/accounting/accounting-utils/accounting-configuration/gl-config/utils/';
export const assetGLConfigApi = {
  getUtils: (params = {}) =>
    erpHttp.get(GL_CONFIG_UTILS_URL, { params: normalizeParams(params) }),
  getGlAccounts: (companyId, search = '', page = 1) =>
    erpHttp.get(GL_CONFIG_UTILS_URL, {
      params: normalizeParams({
        gl_accounts: 'true',
        company_id: companyId,
        ...(search ? { gl_accounts_search: search } : {}),
        ...(page && page > 1 ? { gl_accounts_page: page } : {}),
      }),
    }),
  getConfigs: (companyId, search = '') =>
    erpHttp.get('/api/accounting/gl-config/fetch-configs/', {
      params: normalizeParams({ company: companyId, search }),
    }),
  create: (data, companyId) =>
    erpHttp.post(
      '/api/accounting/gl-config/create-config/',
      { ...data, company: companyId },
      { params: normalizeParams({ company: companyId }) }
    ),
  update: (id, data, companyId) =>
    erpHttp.put(`/api/accounting/gl-config/${id}/update-config/`, data, {
      params: normalizeParams({ company: companyId }),
    }),
};

// Field groups for the Treasury config form (model field name -> label)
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
    fields: [
      ['cheques_in_hand_account', 'Cheques in Hand (asset)'],
      ['cheque_bounce_fee_expense', 'Cheque Bounce Fee Expense'],
    ],
  },
  {
    title: 'Default Analysis Dimension',
    type: 'cost_center',
    fields: [['default_cost_center', 'Default Cost Center']],
  },
];

// Asset GL config account fields (model field name -> [label, required])
export const ASSET_GL_FIELDS = [
  ['asset_account', 'Asset / PPE Account', true],
  ['accumulated_depreciation_account', 'Accumulated Depreciation', false],
  ['depreciation_expense_account', 'Depreciation Expense', false],
  ['impairment_loss_account', 'Impairment Loss', false],
  ['gain_on_disposal_account', 'Gain on Disposal', false],
  ['loss_on_disposal_account', 'Loss on Disposal', false],
  ['revaluation_surplus_account', 'Revaluation Surplus', false],
];
