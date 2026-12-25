import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../utils/productionReportApi';

export const PRODUCTION_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.PRODUCTION_REPORTS,
  {
    apiBasePath: REPORTS_BASE_PATH,
    guideId: 'production-reports',
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Figures come from production documents; the WIP and plant P&L reports also read the general ledger.',
  }
);

export default PRODUCTION_REPORTS_CONFIG;
