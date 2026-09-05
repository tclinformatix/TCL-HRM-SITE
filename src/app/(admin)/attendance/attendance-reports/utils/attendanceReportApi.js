import BaseURL from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'

/**
 * attendanceReportApi — the attendance reports hub's single import surface.
 *
 * Same factory and same shape as the payroll, loan and advance hubs, pointed at the
 * attendance report routes. `report_engine` lives inside the HRM service, so these are
 * served from HRM rather than from ERP.
 */
export const REPORTS_BASE_PATH = '/api/service_attendance/reports'

export const attendanceReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL })
