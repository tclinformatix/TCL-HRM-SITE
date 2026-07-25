import { warehouseApi } from '../../warehouse-management/utils/warehouseApi'
import { stockManagementApi } from '../../stock-management/utils/stock-managementApi'

/**
 * inventoryReportApi — thin facade over the existing inventory services so the
 * report hub has a single import surface. No new network code: it reuses the
 * warehouse utils (company list) and the stock-management balance/ledger/
 * analytics endpoints that already power the Stock Management page.
 */
export const inventoryReportApi = {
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
