import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { erpHttp, normalizeParams } from '@/utils/httpClient'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * Shared HTTP paths, payload helpers, and cross-cutting API calls for Planning & Forecasting.
 *
 * New / refactored modules use `erpHttp` + relative `PM_PATH` / `PLANNING_PATH` (or `createCrudApi`
 * with `{ service: 'erp' }`). Legacy exports (`PM_BASE`, `PLANNING_BASE`, `getHeaders`,
 * `handleApiError`, `toPagination`) remain temporarily for un-refactored hubs (Phases 5.9 / 6.4 / 6.5).
 */

export const PM_PATH = '/api/project-management'
export const PLANNING_PATH = `${PM_PATH}/planning`

export const PM_BASE = `${ERP_BASE_URL}${PM_PATH}`
export const PLANNING_BASE = `${ERP_BASE_URL}${PLANNING_PATH}`

export { erpHttp }

/**
 * Unwraps single-record detail responses that may arrive either flat (`{ id, ... }`)
 * or wrapped (`{ data: { id, ... } }`).
 */
export const unwrapPlanningRecord = (res) =>
  res?.data && typeof res.data === 'object' && !Array.isArray(res.data) ? res.data : res

/**
 * Normalizes either a primitive companyId or a params object into clean snake_case query params.
 */
export const toPlanningCompanyParams = (companyIdOrParams = {}) => {
  if (typeof companyIdOrParams === 'string' || typeof companyIdOrParams === 'number') {
    return companyIdOrParams ? { company_id: companyIdOrParams } : {}
  }
  return normalizeParams(companyIdOrParams, {
    keyMap: { company: 'company_id', companyId: 'company_id', company_id: 'company_id' },
  })
}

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

/** Normalize the planning paginator ({count,total_pages,current_page,page_size}) -> table pagination. */
export const toPagination = (data) => ({
  currentPage: data?.current_page ?? 1,
  totalPage: data?.total_pages ?? 1,
  totalRecords: data?.count ?? 0,
  pageSize: data?.page_size ?? 20,
  previousPage: data?.previous ? (data?.current_page ?? 1) - 1 : null,
  nextPage: data?.next ? (data?.current_page ?? 1) + 1 : null,
})

const getPlanningCommonUtils = (params = {}) =>
  erpHttp.get(`${PLANNING_PATH}/utility/utils/`, {
    params: toPlanningCompanyParams(params),
  })
getPlanningCommonUtils._scopeKey = `${erpHttp.baseUrl || ''}${PLANNING_PATH}/utility/utils/`

/**
 * Cross-cutting Planning & Forecasting endpoints backed by `erpHttp`.
 */
export const planningCommonApi = {
  getUtils: getPlanningCommonUtils,

  /** Tier-4 portfolio cockpit RAG grid (may be unavailable until Tier 4 ships -> caller falls back). */
  portfolioHealth: (companyId) =>
    erpHttp.get(`${PM_PATH}/dashboard/cockpit/portfolio-health/`, {
      params: normalizeParams({ company_id: companyId }),
    }),

  /** Tier-4 per-project KPI snapshot (degrades gracefully on the Workspace header/Overview). */
  projectHealth: (projectCode) =>
    erpHttp.get(`${PM_PATH}/dashboard/cockpit/${projectCode}/project-health/`),
}
