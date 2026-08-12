import { createReportApi } from '@/utils/reportApi'

/**
 * procurementReportApi — the procurement reports hub's single import surface.
 * Same shape as inventory's/requisition's, built on the shared factory — see
 * `requisition-management/requisition-reports/utils/requisitionReportApi.js`.
 */
export const REPORTS_BASE_PATH = '/api/procurement/reports'

export const procurementReportApi = createReportApi(REPORTS_BASE_PATH)
