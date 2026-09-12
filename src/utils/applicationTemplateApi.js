import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * applicationTemplateApi — company-authored Loan / Salary Advance application
 * templates, plus the per-company module settings that sit beside them.
 *
 * One file, not one per module: the two settings pages differ only in a module
 * string and a URL prefix, and the backend is built the same way
 * (`BaseModuleSettingsViewSet` bound to each model by a subclass). Duplicating
 * this per module is what produced the pair of byte-identical loan/advance
 * report modules the reports rework replaced.
 */

export const MODULE_LOAN = 'LOAN'
export const MODULE_ADVANCE = 'SALARY_ADVANCE'
export const MODULE_PAYROLL_PAYMENT_COLLECTION = 'PAYROLL_PAYMENT_COLLECTION'

export const TEMPLATES_BASE_PATH = '/api/service_payroll/application-templates'

/** Settings live under each module's own prefix so they carry separate features. */
export const SETTINGS_BASE_PATH = {
  [MODULE_LOAN]: '/api/service_payroll/loan/settings',
  [MODULE_ADVANCE]: '/api/service_payroll/salary-advances/settings',
  [MODULE_PAYROLL_PAYMENT_COLLECTION]: '/api/service_payroll/payroll-payment-collection/settings',
}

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
}

const authHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

const handle = async (response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error = new Error(body.error || body.detail || 'Request failed.')
    error.status = response.status
    throw error
  }
  if (response.status === 204) return null
  return response.json()
}

const request = (path, options = {}) =>
  fetch(`${BaseURL}${path}`, { headers: authHeaders(), ...options }).then(handle)

const query = (params = {}) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    search.append(key, String(value))
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const applicationTemplateApi = {
  // ── templates ─────────────────────────────────────────────────────────────
  list: (module, companyId) =>
    request(`${TEMPLATES_BASE_PATH}/${query({ module, company_id: companyId })}`),

  get: (id) => request(`${TEMPLATES_BASE_PATH}/${id}/`),

  create: (payload) =>
    request(`${TEMPLATES_BASE_PATH}/`, { method: 'POST', body: JSON.stringify(payload) }),

  update: (id, payload) =>
    request(`${TEMPLATES_BASE_PATH}/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }),

  remove: (id) => request(`${TEMPLATES_BASE_PATH}/${id}/`, { method: 'DELETE' }),

  setDefault: (id) =>
    request(`${TEMPLATES_BASE_PATH}/${id}/set-default/`, { method: 'POST', body: '{}' }),

  duplicate: (id, name) =>
    request(`${TEMPLATES_BASE_PATH}/${id}/duplicate/`, {
      method: 'POST',
      body: JSON.stringify(name ? { name } : {}),
    }),

  // ── editor support ────────────────────────────────────────────────────────
  /** Placeholder registry, block types and the module's starting block set. */
  placeholders: (module) =>
    request(`${TEMPLATES_BASE_PATH}/placeholders/${query({ module })}`),

  /**
   * The resolved document as JSON. Rendered from the same `resolve()` the PDF
   * is built from, so the on-screen preview cannot drift from the printed page.
   * Omitting `recordId` renders representative sample data, which is what lets
   * a company design a template before anybody has applied.
   */
  preview: (id, recordId) =>
    request(`${TEMPLATES_BASE_PATH}/${id}/preview/${query({ record_id: recordId })}`),

  /**
   * The same preview for blocks the editor has not saved yet. Validated by the
   * same block rules as a save, so a draft that previews will also save.
   */
  previewDraft: (payload) =>
    request(`${TEMPLATES_BASE_PATH}/preview/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /** Path handed to the PDF-preview proxy (an allow-listed prefix). */
  previewPdfPath: (id) => `${TEMPLATES_BASE_PATH}/${id}/preview/pdf/`,

  // ── module settings ───────────────────────────────────────────────────────
  /** The company selector's source, gated on the settings feature itself. */
  getCompanies: (module) =>
    request(`${SETTINGS_BASE_PATH[module]}/utils/`).then((data) => data?.companies || []),

  /** Always resolves: an unconfigured company gets the model defaults back. */
  getSettings: (module, companyId) => {
    const base = SETTINGS_BASE_PATH[module]
    const endpoint = base.endsWith('/settings') ? base : `${base}/settings`
    return request(`${endpoint}/${query({ company_id: companyId })}`)
  },

  saveSettings: (module, settings, payload) =>
    settings?.id
      ? request(`${SETTINGS_BASE_PATH[module]}/${settings.id}/update/`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : request(`${SETTINGS_BASE_PATH[module]}/create/`, {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
}

export default applicationTemplateApi
