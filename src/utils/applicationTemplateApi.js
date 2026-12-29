import { http } from '@/utils/httpClient';

/**
 * applicationTemplateApi — company-authored Loan / Salary Advance application
 * templates, plus the per-company module settings that sit beside them.
 *
 * One file, not one per module: the settings pages differ only in a module
 * string and a URL prefix, and the backend is built the same way
 * (`BaseModuleSettingsViewSet` bound to each model by a subclass).
 */

export const MODULE_LOAN = 'LOAN';
export const MODULE_ADVANCE = 'SALARY_ADVANCE';
export const MODULE_PAYROLL_PAYMENT_COLLECTION = 'PAYROLL_PAYMENT_COLLECTION';

export const TEMPLATES_BASE_PATH = '/api/service_payroll/application-templates';

/** Settings live under each module's own prefix so they carry separate features. */
export const SETTINGS_BASE_PATH = {
  [MODULE_LOAN]: '/api/service_payroll/loan/settings',
  [MODULE_ADVANCE]: '/api/service_payroll/salary-advances/settings',
  [MODULE_PAYROLL_PAYMENT_COLLECTION]: '/api/service_payroll/payroll-payment-collection/settings',
};

/** Everything a settings page needs to know about which module it is. */
export const MODULE_CONFIG = {
  [MODULE_LOAN]: {
    module: MODULE_LOAN,
    featureName: 'loan-settings',
    title: 'Loan Settings',
    subName: 'Loan',
    noun: 'Loan',
    historyBlock: 'loan_history',
    icon: 'solar:hand-money-broken',
    // Loan-only switches. The advance module has no interest, so this is why
    // the extra fields are configured per module rather than shared.
    extraFields: [
      {
        key: 'enable_interest',
        label: 'Charge interest on loans',
        help: 'Off, loans are repaid as pure principal and every amount stays exactly as it is today. On, each loan gets an amortization schedule at disbursement and payroll recovers principal and interest separately.',
        icon: 'solar:chart-2-broken',
        warn: 'This changes payroll arithmetic. Loans disbursed from now on will be recovered from their amortization schedule, and the ledger will book interest as income.',
      },
      {
        key: 'settlement_interest_method',
        type: 'select',
        label: 'Interest when a loan is settled early',
        help: 'What an employee owes on top of the balance when they pay off a loan ahead of schedule. Installments already due always owe their interest. HR can still waive it on one settlement, with a reason.',
        icon: 'solar:card-recive-broken',
        defaultValue: 'ACCRUED',
        options: [
          { value: 'ACCRUED', label: 'Interest up to the settlement date' },
          { value: 'SCHEDULED', label: 'All interest left on the schedule' },
          { value: 'NONE', label: 'No further interest' },
        ],
        // Without interest there is nothing for this to decide.
        dependsOn: 'enable_interest',
      },
    ],
  },
  [MODULE_ADVANCE]: {
    module: MODULE_ADVANCE,
    featureName: 'salary-advance-settings',
    title: 'Salary Advance Settings',
    subName: 'Salary Advance',
    noun: 'Salary Advance',
    historyBlock: 'advance_history',
    icon: 'solar:wallet-money-broken',
  },
  [MODULE_PAYROLL_PAYMENT_COLLECTION]: {
    module: MODULE_PAYROLL_PAYMENT_COLLECTION,
    featureName: 'payroll-payment-collection-settings',
    title: 'Early Payout Settings',
    subName: 'Early Payout',
    noun: 'Early Payout',
    historyBlock: 'payment_collection_history',
    icon: 'solar:wallet-money-broken',
  },
};

export const applicationTemplateApi = {
  // ── templates ─────────────────────────────────────────────────────────────
  list: (module, companyId) =>
    http.get(`${TEMPLATES_BASE_PATH}/`, {
      params: { module, company_id: companyId },
    }),

  get: (id) => http.get(`${TEMPLATES_BASE_PATH}/${id}/`),

  create: (payload) => http.post(`${TEMPLATES_BASE_PATH}/`, payload),

  update: (id, payload) => http.patch(`${TEMPLATES_BASE_PATH}/${id}/`, payload),

  remove: (id) => http.delete(`${TEMPLATES_BASE_PATH}/${id}/`),

  setDefault: (id) => http.post(`${TEMPLATES_BASE_PATH}/${id}/set-default/`, {}),

  duplicate: (id, name) =>
    http.post(`${TEMPLATES_BASE_PATH}/${id}/duplicate/`, name ? { name } : {}),

  // ── editor support ────────────────────────────────────────────────────────
  /** Placeholder registry, block types and the module's starting block set. */
  placeholders: (module) =>
    http.get(`${TEMPLATES_BASE_PATH}/placeholders/`, { params: { module } }),

  /**
   * The resolved document as JSON. Rendered from the same `resolve()` the PDF
   * is built from, so the on-screen preview cannot drift from the printed page.
   */
  preview: (id, recordId) =>
    http.get(`${TEMPLATES_BASE_PATH}/${id}/preview/`, {
      params: { record_id: recordId },
    }),

  /**
   * The same preview for blocks the editor has not saved yet.
   */
  previewDraft: (payload) => http.post(`${TEMPLATES_BASE_PATH}/preview/`, payload),

  /** Path handed to the PDF-preview proxy (an allow-listed prefix). */
  previewPdfPath: (id) => `${TEMPLATES_BASE_PATH}/${id}/preview/pdf/`,

  // ── module settings ───────────────────────────────────────────────────────
  getUtils: (module) => http.get(`${SETTINGS_BASE_PATH[module]}/utils/`),

  /** The company selector's source, gated on the settings feature itself. */
  getCompanies: (module) =>
    http.get(`${SETTINGS_BASE_PATH[module]}/utils/`).then((data) => data?.companies || []),

  /** Always resolves: an unconfigured company gets the model defaults back. */
  getSettings: (module, companyId) => {
    const base = SETTINGS_BASE_PATH[module];
    const endpoint = base.endsWith('/settings') ? base : `${base}/settings`;
    return http.get(`${endpoint}/`, { params: { company_id: companyId } });
  },

  saveSettings: (module, settings, payload) =>
    settings?.id
      ? http.patch(`${SETTINGS_BASE_PATH[module]}/${settings.id}/update/`, payload)
      : http.post(`${SETTINGS_BASE_PATH[module]}/create/`, payload),
};

export default applicationTemplateApi;
