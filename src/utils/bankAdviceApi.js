import { http, normalizeParams } from '@/utils/httpClient';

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

export const TEMPLATES_BASE_PATH = '/api/service_payroll/payroll/bank-advice-templates';
export const ADVICE_BASE_PATH = '/api/service_payroll/payroll/bank-advice';

/**
 * The company selector's source. Borrowed from the disbursement settings page
 * rather than given an endpoint of its own: it returns exactly the companies
 * this user may configure payroll for, and the template editor is gated on the
 * same `payroll-settings` feature.
 */
const SETTINGS_UTILS_PATH = '/api/service_payroll/payroll/disbursement-settings/utils';

export const ADVICE_STATUSES = [
  { value: 'DRAFT', label: 'Draft', tone: 'secondary' },
  { value: 'ISSUED', label: 'Issued', tone: 'info' },
  { value: 'DISBURSED', label: 'Disbursed', tone: 'success' },
  { value: 'CANCELLED', label: 'Cancelled', tone: 'danger' },
];

export const statusTone = (status) =>
  ADVICE_STATUSES.find((entry) => entry.value === status)?.tone || 'secondary';

export const NUMBER_FORMATS = [
  { value: 'SOUTH_ASIAN', label: 'Lakh / Crore — 20,83,301' },
  { value: 'INTERNATIONAL', label: 'Thousands — 2,083,301' },
];

const query = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
};

/**
 * The template half. Shaped to the same contract `TemplateEditorShell` expects
 * from `applicationTemplateApi` — `create`, `update`, `previewDraft`,
 * `previewPdfPath` — so the shared editor can drive either without knowing
 * which document it is editing.
 */
export const bankAdviceTemplateApi = {
  getCompanies: () =>
    http.get(`${SETTINGS_UTILS_PATH}/`).then((data) => data?.companies || []),

  getUtils: () => http.get(`${SETTINGS_UTILS_PATH}/`),

  list: (companyId) =>
    http.get(`${TEMPLATES_BASE_PATH}/`, {
      params: normalizeParams({ company_id: companyId }),
    }),

  get: (id) => http.get(`${TEMPLATES_BASE_PATH}/${id}/`),

  create: (payload) => http.post(`${TEMPLATES_BASE_PATH}/`, payload),

  update: (id, payload) => http.patch(`${TEMPLATES_BASE_PATH}/${id}/`, payload),

  remove: (id) => http.delete(`${TEMPLATES_BASE_PATH}/${id}/`),

  setDefault: (id) => http.post(`${TEMPLATES_BASE_PATH}/${id}/set-default/`, {}),

  duplicate: (id, name) =>
    http.post(`${TEMPLATES_BASE_PATH}/${id}/duplicate/`, name ? { name } : {}),

  /** Placeholder registry, block types, schedule columns, starting block set. */
  placeholders: () => http.get(`${TEMPLATES_BASE_PATH}/placeholders/`),

  /**
   * The resolved letter as JSON. Rendered by the same `resolve()` the PDF is
   * built from, so the on-screen preview cannot drift from the printed page.
   * Omitting `adviceId` renders representative sample data, which is what lets a
   * company design its layout before it has raised a single letter.
   */
  preview: (id, adviceId) =>
    http.get(`${TEMPLATES_BASE_PATH}/${id}/preview/`, {
      params: normalizeParams({ advice_id: adviceId }),
    }),

  /** The same preview for blocks the editor has not saved yet. */
  previewDraft: (payload) => http.post(`${TEMPLATES_BASE_PATH}/preview/`, payload),

  /** Path handed to the PDF-preview proxy (an allow-listed prefix). */
  previewPdfPath: (id) => `${TEMPLATES_BASE_PATH}/${id}/preview/pdf/`,
};

export const bankAdviceApi = {
  list: (params = {}) =>
    http.get(`${ADVICE_BASE_PATH}/`, {
      params: normalizeParams(params, { keyMap: { company: 'company_id', companyId: 'company_id' } }),
    }),

  get: (id) => http.get(`${ADVICE_BASE_PATH}/${id}/`),

  /**
   * Raise an advice for a selection within a payroll run.
   *
   * `location_ids` or `employee_ids` — one of them is required. The backend
   * refuses a request carrying neither rather than defaulting to the whole run,
   * because an advice that silently widened would instruct the bank to pay more
   * than the person raising it intended.
   */
  generate: (payload) => http.post(`${ADVICE_BASE_PATH}/generate/`, payload),

  update: (id, payload) => http.patch(`${ADVICE_BASE_PATH}/${id}/`, payload),

  remove: (id) => http.delete(`${ADVICE_BASE_PATH}/${id}/`),

  /** Mark as handed to the bank. Freezes the figures. */
  issue: (id) => http.post(`${ADVICE_BASE_PATH}/${id}/issue/`, {}),

  cancel: (id) => http.post(`${ADVICE_BASE_PATH}/${id}/cancel/`, {}),

  /** Which layouts the generate modal may offer. */
  templateOptions: (companyId) =>
    http.get(`${ADVICE_BASE_PATH}/templates/`, {
      params: normalizeParams({ company_id: companyId }),
    }),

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
    http.get(`${ADVICE_BASE_PATH}/eligible-employees/`, {
      params: normalizeParams({ payroll_run_id: payrollRunId }),
    }),

  pdfPath: (id, templateId) =>
    `${ADVICE_BASE_PATH}/${id}/pdf/${query({ template_id: templateId })}`,
};

export default bankAdviceApi;
