import { createReportApi } from '@/utils/reportApi'

/**
 * salesReportApi — the sales reports hub's single import surface, on the shared
 * factory (see `procurement-management/procurement-reports/utils/procurementReportApi.js`).
 */
export const REPORTS_BASE_PATH = '/api/sales/reports'

export const salesReportApi = createReportApi(REPORTS_BASE_PATH)
