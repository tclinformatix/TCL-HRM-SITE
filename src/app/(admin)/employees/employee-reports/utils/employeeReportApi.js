import BaseURL from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'

/** employeeReportApi — the employee reports hub's single import surface. */
export const REPORTS_BASE_PATH = '/api/employee/reports'

export const employeeReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL })
