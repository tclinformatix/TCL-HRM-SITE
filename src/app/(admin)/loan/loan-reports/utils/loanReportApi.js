import BaseURL from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'

/**
 * loanReportApi — the loan reports hub's single import surface.
 *
 * Same shape as the four ERP hubs, built on the same factory, but pointed at
 * HRM: `report_engine` was ported into the HRM service, so the payroll reports
 * are served from port 8000 rather than from ERP.
 */
export const REPORTS_BASE_PATH = '/api/service_payroll/loan/reports'

export const loanReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL })
