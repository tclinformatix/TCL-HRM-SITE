import { createReportApi, buildReportQuery } from '@/utils/reportApi'
import { warehouseApi } from '../../warehouse-management/utils/warehouseApi'
import { stockManagementApi } from '../../stock-management/utils/stock-managementApi'

/**
 * inventoryReportApi — the report hub's single import surface.
 *
 * The catalogue, each report's filters and each report's data all come from the
 * backend report registry, so adding a report needs no frontend change. The
 * legacy interactive views keep using the existing stock-management services.
 * Built on the shared ``createReportApi`` factory (see ``@/utils/reportApi``),
 * which every report module (inventory, requisition, ...) uses identically.
 */

export const REPORTS_BASE_PATH = '/api/inventory-management/reports'

export { buildReportQuery }

const base = createReportApi(REPORTS_BASE_PATH)

/** Relative path handed to the PDF-preview proxy (whitelisted prefix). */
export const reportPdfPath = base.reportPdfPath

export const inventoryReportApi = {
  // ── hub metadata + one-report endpoints (shared engine) ──────────────────
  getCatalogue: base.getCatalogue,
  getFilterOptions: base.getFilterOptions,
  getPreview: base.getPreview,
  downloadExcel: base.downloadExcel,
  reportPdfPath: base.reportPdfPath,

  // ── legacy interactive views (unchanged services) ────────────────────────
  getCompanies: async () => {
    const data = await warehouseApi.getUtils({ static: 'true' })
    return data?.companies || []
  },
  getLedgerUtils: (params) => stockManagementApi.getLedgerUtils(params),
  fetchBalance: (companyId, pageSize, page, filters) =>
    stockManagementApi.fetchBalance(companyId, pageSize, page, filters),
  fetchLedger: (companyId, pageSize, page, filters) =>
    stockManagementApi.fetchLedger(companyId, pageSize, page, filters),
  fetchValuation: (companyId, filters) => stockManagementApi.fetchValuation(companyId, filters),
  fetchGLRecon: (companyId) => stockManagementApi.fetchGLRecon(companyId),
}
