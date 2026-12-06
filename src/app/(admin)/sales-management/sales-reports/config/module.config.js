import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../utils/salesReportApi';

export const SALES_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.SALES_REPORTS, {
  apiBasePath: REPORTS_BASE_PATH,
  guideId: 'sales-reports',
  catalogueBlurb:
    'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Figures are compiled live from sales orders, deliveries, invoices, returns, and receivables.',
});

export default SALES_REPORTS_CONFIG;
