import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../../utils/projectReportApi';

export const PROJECT_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.PROJECT_REPORTS, {
  apiBasePath: REPORTS_BASE_PATH,
  guideId: 'project-reports',
  reportFilter: (report) => !report.financial,
  catalogueBlurb:
    'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Reports that band by work breakdown or project work roll their totals up at every level, and selecting a parent node includes its whole branch.',
});

export default PROJECT_REPORTS_CONFIG;
