import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../utils/accountingReportApi';

export const ACCOUNTING_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.ACCOUNTING_REPORTS,
  {
    apiBasePath: REPORTS_BASE_PATH,
    guideId: 'accounting-reports',
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Every figure is derived live from the general ledger.',
  }
);

export default ACCOUNTING_REPORTS_CONFIG;
