import { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import { warehouseApi } from '../../warehouse-management/utils/warehouseApi'
import { stockManagementApi } from '../../stock-management/utils/stock-managementApi'

/**
 * inventoryReportApi — the report hub's single import surface.
 *
 * The catalogue, each report's filters and each report's data all come from the
 * backend report registry, so adding a report needs no frontend change. The
 * legacy interactive views keep using the existing stock-management services.
 */

export const REPORTS_BASE_PATH = '/api/inventory-management/reports'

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

/** Relative path handed to the PDF-preview proxy (whitelisted prefix). */
export const reportPdfPath = (slug) => `${REPORTS_BASE_PATH}/${slug}/pdf/`

export const inventoryReportApi = {
  // ── hub metadata ─────────────────────────────────────────────────────────
  getCatalogue: async () => {
    const response = await fetch(`${ERP_BASE_URL}${REPORTS_BASE_PATH}/catalogue/list/`, {
      headers: authHeaders(),
    })
    return handle(response)
  },

  getFilterOptions: async (companyId) => {
    const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : ''
    const response = await fetch(`${ERP_BASE_URL}${REPORTS_BASE_PATH}/catalogue/utils/${query}`, {
      headers: authHeaders(),
    })
    return handle(response)
  },

  // ── one report ───────────────────────────────────────────────────────────
  getPreview: async (slug, companyId, filters) => {
    const query = buildReportQuery(companyId, filters)
    const response = await fetch(`${ERP_BASE_URL}${REPORTS_BASE_PATH}/${slug}/preview/?${query}`, {
      headers: authHeaders(),
    })
    return handle(response)
  },

  downloadExcel: async (slug, companyId, filters) => {
    const query = buildReportQuery(companyId, filters)
    const response = await fetch(`${ERP_BASE_URL}${REPORTS_BASE_PATH}/${slug}/excel/?${query}`, {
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

  // ── legacy interactive views (unchanged services) ────────────────────────
  getCompanies: async () => {
    const data = await warehouseApi.getUtils()
    return data?.companies || []
  },
  getLedgerUtils: (companyId) => stockManagementApi.getLedgerUtils(companyId),
  fetchBalance: (companyId, pageSize, page, filters) =>
    stockManagementApi.fetchBalance(companyId, pageSize, page, filters),
  fetchLedger: (companyId, pageSize, page, filters) =>
    stockManagementApi.fetchLedger(companyId, pageSize, page, filters),
  fetchValuation: (companyId, filters) => stockManagementApi.fetchValuation(companyId, filters),
  fetchGLRecon: (companyId) => stockManagementApi.fetchGLRecon(companyId),
}
