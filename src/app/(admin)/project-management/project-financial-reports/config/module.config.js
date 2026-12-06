import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../../utils/projectReportApi';

export const PROJECT_FINANCIAL_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.PROJECT_FINANCIAL_REPORTS,
  {
    apiBasePath: REPORTS_BASE_PATH,
    guideId: 'project-financial-reports',
    reportFilter: (report) => Boolean(report.financial),
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Cost is read from the general ledger through the project’s cost centers, so the P&L, the cost ledger and the cost summary tie out to each other and to the trial balance.',
  }
);

export default PROJECT_FINANCIAL_REPORTS_CONFIG;
