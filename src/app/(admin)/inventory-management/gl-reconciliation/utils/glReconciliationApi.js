import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { utilsQuery } from '@/utils/utilsFetcher'

const API_BASE_URL = ERP_BASE_URL
const ROOT = `${API_BASE_URL}/api/inventory-management/gl-reconciliation`

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token')
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    const message = error.error || error.detail || 'API request failed'
    const nonFieldMatch = String(message).match(/non_field_errors.*?string='([^']+)'/)
    const err = new Error(nonFieldMatch ? nonFieldMatch[1] : message)
    err.status = response.status
    throw err
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

const qs = (params = {}) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    search.set(key, String(value))
  })
  const s = search.toString()
  return s ? `?${s}` : ''
}

const get = async (path, params) => handleApiError(await fetch(`${ROOT}${path}${qs(params)}`, { headers: getHeaders() }))

const send = async (path, body, method = 'POST') =>
  handleApiError(
    await fetch(`${ROOT}${path}`, {
      method,
      headers: getHeaders(),
      body: JSON.stringify(body || {}),
    }),
  )

export const glReconciliationApi = {
  getUtils: (params = {}) => get('/reconciliation/utils/', utilsQuery(params)),

  /**
   * The live decomposition, with no document behind it. Cheap enough for a dashboard
   * when called with detailed=false — that mode skips per-document enumeration.
   */
  preview: (companyId, { asOf, warehouse, detailed = true } = {}) =>
    get('/reconciliation/preview/', {
      company_id: companyId,
      as_of: asOf,
      warehouse,
      detailed,
    }),

  list: (companyId, pageSize = 10, page = 1, filters = {}) =>
    get('/reconciliation/fetch/', {
      company_id: companyId,
      page_size: pageSize,
      page,
      ...filters,
    }),

  getDetails: (id) => get(`/reconciliation/${id}/detail/`),

  create: (payload) => send('/reconciliation/create/', payload),
  run: (id) => send(`/reconciliation/${id}/run/`),
  submit: (id) => send(`/reconciliation/${id}/submit/`),
  approve: (id) => send(`/reconciliation/${id}/approve/`),
  reject: (id, reason) => send(`/reconciliation/${id}/reject/`, { reason }),
  reopen: (id, reason) => send(`/reconciliation/${id}/reopen/`, { reason }),
  setOverride: (id, overrideReason) => send(`/reconciliation/${id}/override/`, { override_reason: overrideReason }),

  /** Raise the correcting document for one reconciling line. Never posts a plug. */
  routeLine: (id, payload) => send(`/reconciliation/${id}/route-line/`, payload),

  // ── control account registry ──────────────────────────────────────────────
  listControlAccounts: (companyId, isActive) => get('/control-account/fetch/', { company_id: companyId, is_active: isActive }),
  listUnregisteredAccounts: (companyId) => get('/control-account/unregistered/', { company_id: companyId }),
  seedControlAccounts: (companyId, dryRun = false) => send('/control-account/seed/', { company_id: companyId, dry_run: dryRun }),
  createControlAccount: (payload) => send('/control-account/create/', payload),
  updateControlAccount: (id, payload) => send(`/control-account/${id}/update/`, payload, 'PATCH'),
}
