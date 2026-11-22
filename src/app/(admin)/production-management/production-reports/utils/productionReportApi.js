import { createReportApi } from '@/utils/reportApi'

/** productionReportApi — the production reports hub's single import surface, on the shared factory. */
export const REPORTS_BASE_PATH = '/api/production/reports'

export const productionReportApi = createReportApi(REPORTS_BASE_PATH)
