import { createReportApi } from '@/utils/reportApi'

/**
 * project_management's report engine instance — same factory every
 * report-driven module (inventory, requisition, ...) shares. See
 * `ERP Backend/project_management/reports/base` for the backend side.
 */
export const projectReportApi = createReportApi('/api/project-management/reports')
export const { reportPdfPath } = projectReportApi
