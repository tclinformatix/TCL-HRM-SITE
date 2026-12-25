import { createReportApi, buildReportQuery } from '@/core';
import { stockManagementApi } from '../../stock-management/utils/stock-managementApi';

/**
 * inventoryReportApi — the inventory report hub's single import surface.
 *
 * Spreads the shared `createReportApi` factory (`basePath`, `baseUrl`, `getCatalogue`,
 * `getFilterOptions`, `getCompanies`, `lookup`, `getPreview`, `downloadExcel`,
 * `reportPdfPath`) while keeping the three legacy interactive explorer service calls.
 */
export const REPORTS_BASE_PATH = '/api/inventory-management/reports';

export { buildReportQuery };

const base = createReportApi(REPORTS_BASE_PATH);

/** Relative path handed to the PDF-preview proxy (whitelisted prefix). */
export const reportPdfPath = base.reportPdfPath;

export const inventoryReportApi = {
  ...base,

  // ── legacy interactive explorer services ─────────────────────────────────
  getLedgerUtils: (companyId) => stockManagementApi.getLedgerUtils(companyId),
  fetchBalance: (companyId, pageSize, page, filters) =>
    stockManagementApi.fetchBalance(companyId, pageSize, page, filters),
  fetchLedger: (companyId, pageSize, page, filters) =>
    stockManagementApi.fetchLedger(companyId, pageSize, page, filters),
  fetchValuation: (companyId, filters) => stockManagementApi.fetchValuation(companyId, filters),
  fetchGLRecon: (companyId) => stockManagementApi.fetchGLRecon(companyId),
};

export default inventoryReportApi;
