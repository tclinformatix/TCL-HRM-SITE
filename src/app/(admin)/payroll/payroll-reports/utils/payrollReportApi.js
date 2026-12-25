import BaseURL from '@/components/utils/BaseURL'
import { createReportApi } from '@/core'

/**
 * payrollReportApi — the payroll reports hub's single import surface.
 *
 * Same factory and same shape as the loan and advance hubs, pointed at the payroll
 * report routes. `report_engine` lives inside the HRM service, so these are served from
 * HRM rather than from ERP.
 */
export const REPORTS_BASE_PATH = '/api/service_payroll/payroll/reports'

export const payrollReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL })

export default payrollReportApi
