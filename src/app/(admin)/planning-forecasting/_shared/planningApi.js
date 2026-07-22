import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * Shared low-level helpers + cross-cutting calls for the Planning & Forecasting module.
 * Per-feature clients (structureApi, projectsApi, …) import { getHeaders, handleApiError, PLANNING_BASE }
 * from here so every request follows the same shape (see frontend doc `00 §3`).
 */

const API = ERP_BASE_URL

export const PM_BASE = `${API}/api/project-management`
export const PLANNING_BASE = `${PM_BASE}/planning`

export const getHeaders = () => ({
  Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
  'Content-Type': 'application/json',
})

export const handleApiError = async (res) => {
  if (!res.ok) {
    const e = await res.json().catch(() => ({ error: 'Unknown error occurred' }))
    let message = e.error || e.detail
    if (!message && typeof e === 'object' && e !== null) {
      const parts = []
      Object.entries(e).forEach(([k, v]) => {
        const field = k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        if (Array.isArray(v)) parts.push(`${field}: ${v.join(', ')}`)
        else if (typeof v === 'string') parts.push(`${field}: ${v}`)
      })
      if (parts.length) message = parts.join(' | ')
    }
    const err = new Error(message || 'Request failed')
    err.status = res.status
    throw err
  }
  if (res.status === 204 || res.headers.get('content-length') === '0') return null
  return res.json()
}

/** Normalize the planning paginator ({count,total_pages,current_page,page_size}) → table pagination. */
export const toPagination = (data) => ({
  currentPage: data?.current_page ?? 1,
  totalPage: data?.total_pages ?? 1,
  totalRecords: data?.count ?? 0,
  pageSize: data?.page_size ?? 20,
  previousPage: data?.previous ? (data?.current_page ?? 1) - 1 : null,
  nextPage: data?.next ? (data?.current_page ?? 1) + 1 : null,
})

/**
 * Companies + projects source for the module's required company filter and project pickers.
 * Reuses the project-management project-works utils endpoint (same module, returns company
 * snapshots and {project_code, project_name} for a company).
 */
export const planningCommonApi = {
  getUtils: async (params = {}) => {
    let queryString = ''
    if (typeof params === 'string' || typeof params === 'number') {
      if (params) queryString = `company_id=${params}`
    } else if (params && typeof params === 'object') {
      const parts = []
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        }
      })
      queryString = parts.join('&')
    }
    return handleApiError(
      await fetch(`${PLANNING_BASE}/utility/utils/${queryString ? `?${queryString}` : ''}`, { headers: getHeaders() }),
    )
  },

  /** Tier-4 portfolio cockpit RAG grid (may be unavailable until Tier 4 ships → caller falls back). */
  portfolioHealth: async (companyId) => {
    const p = new URLSearchParams({ company_id: companyId })
    return handleApiError(
      await fetch(`${PM_BASE}/dashboard/cockpit/portfolio-health/?${p}`, { headers: getHeaders() }),
    )
  },

  /** Tier-4 per-project KPI snapshot (degrades gracefully on the Workspace header/Overview). */
  projectHealth: async (projectCode) =>
    handleApiError(
      await fetch(`${PM_BASE}/dashboard/cockpit/${projectCode}/project-health/`, { headers: getHeaders() }),
    ),
}
