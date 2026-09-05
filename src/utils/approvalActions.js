import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { authenticatedFetch } from '@/utils/secureTokenManager'

/**
 * Acting on an Approval Center row, whichever service it came from.
 *
 * The dashboard performs no approvals of its own. Every row arrives carrying an
 * `actions` block naming the OWNING MODULE'S endpoint, and this posts to it —
 * so the layer rules, the "is it your turn" check and the transaction all still
 * run exactly where they always did, in the module that owns the record. If
 * they change, this follows for free; there is nothing here to keep in step.
 *
 * ## Two shapes, one contract
 *
 * The two services describe their actions differently, because they were built
 * apart and ERP's has shipped for longer:
 *
 *   ERP  `{ approve: '/api/…/7/approve/', reject: '/api/…/7/reject/' }`
 *   HRM  `{ approve: '…', reject: '…', method: 'POST'|'PATCH', service: 'hrm',
 *           comment_required_on_reject: true, requires_form: false }`
 *
 * Normalising here rather than changing ERP keeps this a one-service change:
 * ERP is a separate deployment, and a payload contract spanning two release
 * trains is not something to break for tidiness.
 *
 * `requires_form` is HRM's way of saying an approval needs inputs this panel
 * cannot collect — salary increment takes a recommended structure, designation
 * and location. Those rows get a link, not a button, because posting an empty
 * approval would silently discard the approver's recommendation.
 */

const SERVICE_BASES = { hrm: BaseURL, erp: ERP_BASE_URL }

/** ERP sends bare strings; HRM sends an object. Both become an object. */
export const normaliseApprovalActions = (row) => {
  const actions = row?.actions
  if (!actions || typeof actions !== 'object') return null

  const service = actions.service || row?.source || 'hrm'
  const method = actions.method || 'POST'
  const pick = (value) => (typeof value === 'string' && value ? value : null)

  return {
    service,
    method,
    approve: pick(actions.approve),
    reject: pick(actions.reject),
    // ERP's engine rejects an empty rejection comment, and HRM says so
    // explicitly. Defaulting to true is the safe direction: asking for a reason
    // nobody needed costs a sentence, omitting one the engine demands costs a
    // failed POST the user cannot interpret.
    commentRequiredOnReject: actions.comment_required_on_reject !== false,
    requiresForm: Boolean(actions.requires_form),
  }
}

/** True when this row can be decided here rather than only opened. */
export const canActInline = (row) => {
  const actions = normaliseApprovalActions(row)
  return Boolean(actions && !actions.requiresForm && (actions.approve || actions.reject))
}

const absolute = (service, path) => {
  const base = (SERVICE_BASES[service] || BaseURL).replace(/\/+$/, '')
  return `${base}${path}`
}

const readError = async (response) => {
  try {
    const body = await response.json()
    const detail = body?.error || body?.detail || body?.message
    if (typeof detail === 'string') return detail
    if (detail) return JSON.stringify(detail)
  } catch {
    /* a non-JSON body tells us nothing useful */
  }
  if (response.status === 403) return 'You are not permitted to act on this item.'
  if (response.status === 404) return 'This item no longer exists.'
  return 'The action could not be completed.'
}

/**
 * Approve or reject one row.
 *
 * @param {object} row      an Approval Center queue row
 * @param {'approve'|'reject'} verb
 * @param {string} [comments]
 * @returns {Promise<{ok: boolean, error?: string, data?: object}>}
 *
 * Resolves rather than throws on a refusal: "it is no longer your turn" is a
 * normal outcome on a panel that has been open for a while, and the caller
 * renders it beside the row instead of as a crash.
 */
export const runApprovalAction = async (row, verb, comments = '') => {
  const actions = normaliseApprovalActions(row)
  const path = actions?.[verb]
  if (!path) {
    return { ok: false, error: 'This item has to be opened to be decided.' }
  }

  try {
    const response = await authenticatedFetch(absolute(actions.service, path), {
      method: actions.method,
      body: JSON.stringify({ comments }),
    })
    if (!response.ok) {
      return { ok: false, error: await readError(response) }
    }
    let data = null
    try {
      data = await response.json()
    } catch {
      /* some of these endpoints answer 200 with an empty body */
    }
    return { ok: true, data }
  } catch (error) {
    return { ok: false, error: error?.message || 'The request could not be sent.' }
  }
}

export default runApprovalAction
