import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'

/**
 * createReportApi — the report hub's single import surface, generalised over
 * the report engine's three endpoints (catalogue/preview/pdf/excel). Every
 * report module (inventory, requisition, ...) shares this shape because the
 * backend engine (report_engine) shares it too — see
 * `inventory_management/reports/base` and `requisition_management/reports/base`.
 */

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
  return response.json()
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
 *                           '/api/requisition-management/reports'
 */
export const createReportApi = (basePath) => ({
  basePath,

  /** Relative path handed to the PDF-preview proxy (whitelisted prefix). */
  reportPdfPath: (slug) => `${basePath}/${slug}/pdf/`,

  // ── hub metadata ─────────────────────────────────────────────────────────
  getCatalogue: async () => {
    const response = await fetch(`${ERP_BASE_URL}${basePath}/catalogue/list/`, {
      headers: authHeaders(),
    })
    return handle(response)
  },

  /** ``params`` narrows dependent option lists (e.g. `{ project }` for cost centers/divisions). */
  getFilterOptions: async (companyId, params = {}) => {
    const query = new URLSearchParams()
    if (companyId) query.append('company_id', companyId)
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.append(key, value)
    })
    const response = await fetch(`${ERP_BASE_URL}${basePath}/catalogue/utils/?${query.toString()}`, {
      headers: authHeaders(),
    })
    return handle(response)
  },

  /** ``catalogue/utils/`` always includes the user's companies, company_id or not. */
  getCompanies: async () => {
    const data = await handle(
      await fetch(`${ERP_BASE_URL}${basePath}/catalogue/utils/`, { headers: authHeaders() }),
    )
    return data?.companies || []
  },

  // ── one report ───────────────────────────────────────────────────────────
  getPreview: async (slug, companyId, filters) => {
    const query = buildReportQuery(companyId, filters)
    const response = await fetch(`${ERP_BASE_URL}${basePath}/${slug}/preview/?${query}`, {
      headers: authHeaders(),
    })
    return handle(response)
  },

  downloadExcel: async (slug, companyId, filters) => {
    const query = buildReportQuery(companyId, filters)
    const response = await fetch(`${ERP_BASE_URL}${basePath}/${slug}/excel/?${query}`, {
      headers: { Authorization: `Bearer ${secureTokenManager.getToken('access_token')}` },
    })
    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      throw new Error(body.error || 'Failed to export Excel.')
    }
    const disposition = response.headers.get('content-disposition') || ''
    const match = disposition.match(/filename\s*=\s*"?([^";]+)"?/i)
    return { blob: await response.blob(), filename: (match?.[1] || `${slug}.xlsx`).trim() }
  },
})
