import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * bankAdviceApi — salary advice letters and the company-authored layouts they
 * are rendered from.
 *
 * Two endpoint families in one module because the pages use them together: the
 * advice list links to the template editor, and the generate modal has to know
 * which layouts exist before it can raise anything.
 *
 * Note the split in what each half returns. A template is stored *layout*; an
 * advice is stored *data* — reference number, bank, and one row per employee —
 * and its PDF is rendered on demand from both. Nothing here ever downloads or
 * caches a document; `pdfPath` hands a path to the PDF-preview proxy.
 */

export const TEMPLATES_BASE_PATH = '/api/service_payroll/payroll/bank-advice-templates'
export const ADVICE_BASE_PATH = '/api/service_payroll/payroll/bank-advice'

/**
 * The company selector's source. Borrowed from the disbursement settings page
 * rather than given an endpoint of its own: it returns exactly the companies
 * this user may configure payroll for, and the template editor is gated on the
 * same `payroll-settings` feature.
 */
const SETTINGS_UTILS_PATH = '/api/service_payroll/payroll/disbursement-settings/utils'

export const ADVICE_STATUSES = [
  { value: 'DRAFT', label: 'Draft', tone: 'secondary' },
  { value: 'ISSUED', label: 'Issued', tone: 'info' },
  { value: 'DISBURSED', label: 'Disbursed', tone: 'success' },
  { value: 'CANCELLED', label: 'Cancelled', tone: 'danger' },
]

export const statusTone = (status) =>
  ADVICE_STATUSES.find((entry) => entry.value === status)?.tone || 'secondary'

export const NUMBER_FORMATS = [
  { value: 'SOUTH_ASIAN', label: 'Lakh / Crore — 20,83,301' },
  { value: 'INTERNATIONAL', label: 'Thousands — 2,083,301' },
]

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

/**
 * The template half. Shaped to the same contract `TemplateEditorShell` expects
 * from `applicationTemplateApi` — `create`, `update`, `previewDraft`,
 * `previewPdfPath` — so the shared editor can drive either without knowing
 * which document it is editing.
 */
export const bankAdviceTemplateApi = {
  getCompanies: () =>
    request(`${SETTINGS_UTILS_PATH}/`).then((data) => data?.companies || []),

  list: (companyId) => request(`${TEMPLATES_BASE_PATH}/${query({ company_id: companyId })}`),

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

  /** Placeholder registry, block types, schedule columns, starting block set. */
  placeholders: () => request(`${TEMPLATES_BASE_PATH}/placeholders/`),

  /**
   * The resolved letter as JSON. Rendered by the same `resolve()` the PDF is
   * built from, so the on-screen preview cannot drift from the printed page.
   * Omitting `adviceId` renders representative sample data, which is what lets a
   * company design its layout before it has raised a single letter.
   */
  preview: (id, adviceId) =>
    request(`${TEMPLATES_BASE_PATH}/${id}/preview/${query({ advice_id: adviceId })}`),

  /** The same preview for blocks the editor has not saved yet. */
  previewDraft: (payload) =>
    request(`${TEMPLATES_BASE_PATH}/preview/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /** Path handed to the PDF-preview proxy (an allow-listed prefix). */
  previewPdfPath: (id) => `${TEMPLATES_BASE_PATH}/${id}/preview/pdf/`,
}

export const bankAdviceApi = {
  list: (params) => request(`${ADVICE_BASE_PATH}/${query(params)}`),

  get: (id) => request(`${ADVICE_BASE_PATH}/${id}/`),

  /**
   * Raise an advice for a selection within a payroll run.
   *
   * `location_ids` or `employee_ids` — one of them is required. The backend
   * refuses a request carrying neither rather than defaulting to the whole run,
   * because an advice that silently widened would instruct the bank to pay more
   * than the person raising it intended.
   */
  generate: (payload) =>
    request(`${ADVICE_BASE_PATH}/generate/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id, payload) =>
    request(`${ADVICE_BASE_PATH}/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }),

  remove: (id) => request(`${ADVICE_BASE_PATH}/${id}/`, { method: 'DELETE' }),

  /** Mark as handed to the bank. Freezes the figures. */
  issue: (id) => request(`${ADVICE_BASE_PATH}/${id}/issue/`, { method: 'POST', body: '{}' }),

  cancel: (id) => request(`${ADVICE_BASE_PATH}/${id}/cancel/`, { method: 'POST', body: '{}' }),

  /** Which layouts the generate modal may offer. */
  templateOptions: (companyId) =>
    request(`${ADVICE_BASE_PATH}/templates/${query({ company_id: companyId })}`),

  /**
   * Who this run can be advised for, and why somebody might not be.
   *
   * Answered from the payroll records rather than the run's employee roster, so
   * the picker and the generator agree on who is payable. Each row carries its
   * own `selectable` and `flags` — the modal never re-derives that rule, because
   * a second implementation of it is how a picker starts disagreeing with the
   * letter it produces.
   */
  eligibleEmployees: (payrollRunId) =>
    request(`${ADVICE_BASE_PATH}/eligible-employees/${query({ payroll_run_id: payrollRunId })}`),

  pdfPath: (id, templateId) =>
    `${ADVICE_BASE_PATH}/${id}/pdf/${query({ template_id: templateId })}`,
}

export default bankAdviceApi
