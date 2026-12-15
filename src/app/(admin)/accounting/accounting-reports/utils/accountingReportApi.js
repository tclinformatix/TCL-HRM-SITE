import { createReportApi } from '@/core'

export const REPORTS_BASE_PATH = '/api/accounting/reports'
export const accountingReportApi = createReportApi(REPORTS_BASE_PATH)
