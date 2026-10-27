import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * Minimal fetch helpers for ERP endpoints that answer `{error: '...'}` on failure and
 * `{pagination: {...}, results: [...]}` for lists. Same contract as the per-page api
 * files (vendorApi, receiptApi) — shared here so the sales and production pages do not
 * each carry a copy.
 */
const headers = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

const handle = async (response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
    const err = new Error(body.error || body.detail || 'Request failed')
    err.status = response.status
    err.body = body
    throw err
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null
  return response.json()
}

export const buildQuery = (params = {}) => {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') qs.append(key, value)
  })
  const text = qs.toString()
  return text ? `?${text}` : ''
}

export const erpUrl = (path, params) => `${ERP_BASE_URL}/api/${path}${buildQuery(params)}`

export const erpGet = (path, params) => fetch(erpUrl(path, params), { headers: headers() }).then(handle)
export const erpPost = (path, body, params) =>
  fetch(erpUrl(path, params), { method: 'POST', headers: headers(), body: JSON.stringify(body || {}) }).then(handle)
export const erpPut = (path, body, params) =>
  fetch(erpUrl(path, params), { method: 'PUT', headers: headers(), body: JSON.stringify(body || {}) }).then(handle)
export const erpDelete = (path, params) =>
  fetch(erpUrl(path, params), { method: 'DELETE', headers: headers() }).then(handle)

/** A paginated list, flattened to the shape `useServerList` / `paginationOf` read. */
export const erpPage = async (path, params) => {
  const data = await erpGet(path, params)
  const meta = data?.pagination || {}
  return {
    results: data?.results || [],
    current_page: meta.current_page ?? 1,
    total_pages: meta.total_pages ?? 1,
    count: meta.total_count ?? (data?.results || []).length,
    next: meta.next_page ?? null,
    previous: meta.previous_page ?? null,
  }
}

/** Companies the user may act in (same lookup the accounting pages use). */
export const fetchCompanies = async () => {
  const data = await erpGet('accounting/accounting-utils/journal-entries/utils/')
  const list = data?.companies || []
  return Array.isArray(list[0]) ? list[0] : list
}

export const unwrap = (response) => response?.data ?? response
