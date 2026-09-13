import BaseURL from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'

/**
 * leaveReportApi — the leave reports hub's single import surface.
 *
 * Mounted under the same `reports/` prefix as the module's older summary and
 * PDF-download endpoints; no path collides and both keep working.
 */
export const REPORTS_BASE_PATH = '/api/service_leave_management/reports'

export const leaveReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL })
