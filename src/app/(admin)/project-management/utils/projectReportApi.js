import { createReportApi } from '@/core';

/**
 * project_management's report engine instance — shared by both
 * `/project-management/project-reports` (operational) and
 * `/project-management/project-financial-reports` (financial).
 */
export const REPORTS_BASE_PATH = '/api/project-management/reports';
export const projectReportApi = createReportApi(REPORTS_BASE_PATH);
export const { reportPdfPath } = projectReportApi;

export default projectReportApi;
