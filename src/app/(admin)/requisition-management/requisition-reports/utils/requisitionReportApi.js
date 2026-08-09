import { createReportApi } from '@/utils/reportApi'

/**
 * requisitionReportApi — the requisition reports hub's single import surface.
 * Same shape as inventory's, built on the shared factory — see
 * `inventory-management/inventory-reports/utils/inventoryReportApi.js`.
 */
export const REPORTS_BASE_PATH = '/api/requisition-management/reports'

export const requisitionReportApi = createReportApi(REPORTS_BASE_PATH)
