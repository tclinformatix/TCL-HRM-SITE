import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../utils/procurementReportApi';

export const PROCUREMENT_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.PROCUREMENT_REPORTS,
  {
    apiBasePath: REPORTS_BASE_PATH,
    guideId: 'procurement-reports',
    dependentFilterKeys: ['project'],
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Selecting a project narrows the cost center filter automatically.',
  }
);

export default PROCUREMENT_REPORTS_CONFIG;
