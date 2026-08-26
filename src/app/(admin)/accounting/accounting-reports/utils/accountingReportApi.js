import { createReportApi } from '@/utils/reportApi'

export const REPORTS_BASE_PATH = '/api/accounting/reports'
export const accountingReportApi = createReportApi(REPORTS_BASE_PATH)
