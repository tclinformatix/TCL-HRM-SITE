import BaseURL from '@/components/utils/BaseURL'
import { createReportApi } from '@/core'

/** approvalReportApi — the approval reports hub's single import surface. */
export const REPORTS_BASE_PATH = '/api/dashboard/reports'

export const approvalReportApi = createReportApi(REPORTS_BASE_PATH, { baseUrl: BaseURL })

export default approvalReportApi
