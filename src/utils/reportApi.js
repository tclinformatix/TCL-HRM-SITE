import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { authenticatedFetch } from '@/utils/secureTokenManager'

/**
 * createReportApi — the report hub's single import surface, generalised over
 * the report engine's three endpoints (catalogue/preview/pdf/excel). Every
 * report module (inventory, requisition, ...) shares this shape because the
 * backend engine (report_engine) shares it too — see
 * `inventory_management/reports/base` and `requisition_management/reports/base`.
 */

const handle = async (response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error = new Error(body.error || body.detail || 'Request failed.')
    error.status = response.status
    throw error
  }
  return response.json()
}

const parseDownloadFilename = (disposition, fallback) => {
  const encoded = String(disposition || '').match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].trim().replace(/^['"]|['"]$/g, ''))
    } catch {
      return encoded[1].trim().replace(/^['"]|['"]$/g, '')
    }
  }
  const plain = String(disposition || '').match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)
  return (plain?.[1] || plain?.[2] || fallback).trim()
}

export const buildReportQuery = (companyId, filters = {}) => {
  const query = new URLSearchParams()
  if (companyId) query.append('company_id', companyId)
  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === false) return
    query.append(key, value === true ? 'true' : String(value))
  })
  return query.toString()
}

/**
 * @param {string} basePath e.g. '/api/inventory-management/reports' or
 *                           '/api/service_payroll/loan/reports'
 * @param {object} [options]
 * @param {string} [options.baseUrl] which service hosts the reports. Defaults to
 *   ERP so every existing caller is unaffected; the HRM payroll hubs pass
 *   `BaseURL`, because `report_engine` now lives in both services.
 */
export const createReportApi = (basePath, { baseUrl = ERP_BASE_URL } = {}) => ({
  basePath,
  baseUrl,

  /** Relative path handed to the PDF-preview proxy (whitelisted prefix). */
  reportPdfPath: (slug) => `${basePath}/${slug}/pdf/`,

  // ── hub metadata ─────────────────────────────────────────────────────────
  getCatalogue: async () => {
    const response = await authenticatedFetch(`${baseUrl}${basePath}/catalogue/list/`)
    return handle(response)
  },

  /** ``params`` narrows dependent option lists (e.g. `{ project }` for cost centers/divisions). */
  getFilterOptions: async (companyId, params = {}) => {
    const query = new URLSearchParams()
    if (companyId) query.append('company_id', companyId)
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.append(key, value)
    })
    const qs = query.toString()
    const response = await authenticatedFetch(
      `${baseUrl}${basePath}/catalogue/utils/${qs ? `?${qs}` : ''}`,
    )
    return handle(response)
  },

  /** ``catalogue/utils/`` always includes the user's companies, company_id or not. */
  getCompanies: async () => {
    const data = await handle(
      await authenticatedFetch(`${baseUrl}${basePath}/catalogue/utils/`),
    )
    return data?.companies || []
  },

  /** Generic paginated/searchable option source — see `<domain>/reports/base/lookup_views.py`. */
  lookup: async (path, params = {}, search = '', page = 1) => {
    const query = new URLSearchParams()
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
    })
    if (search) query.set('search', search)
    query.set('page', String(page || 1))
    const response = await authenticatedFetch(
      `${baseUrl}${basePath}/lookups/${path}/?${query.toString()}`,
    )
    return handle(response)
  },

  // ── one report ───────────────────────────────────────────────────────────
  /** `page` is omitted entirely when not given, so the response stays the full, unpaginated payload. */
  getPreview: async (slug, companyId, filters, page, pageSize) => {
    const params = new URLSearchParams(buildReportQuery(companyId, filters))
    if (page) {
      params.set('page', String(page))
      params.set('page_size', String(pageSize || 25))
    }
    const qs = params.toString()
    const response = await authenticatedFetch(
      `${baseUrl}${basePath}/${slug}/preview/${qs ? `?${qs}` : ''}`,
    )
    return handle(response)
  },

  downloadExcel: async (slug, companyId, filters) => {
    const query = buildReportQuery(companyId, filters)
    const response = await authenticatedFetch(
      `${baseUrl}${basePath}/${slug}/excel/${query ? `?${query}` : ''}`,
    )
    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      throw new Error(body.error || body.detail || 'Failed to export Excel.')
    }
    const filename = parseDownloadFilename(
      response.headers.get('content-disposition'),
      `${slug}.xlsx`,
    )
    return { blob: await response.blob(), filename }
  },
})
