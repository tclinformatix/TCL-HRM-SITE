import BaseURL from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'

/** advanceReportApi — the salary advance reports hub, served by HRM. */
export const REPORTS_BASE_PATH = '/api/service_payroll/salary-advances/reports'

export const advanceReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL })
