import { defineReportConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const LOAN_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.LOAN_REPORT, {
  apiBasePath: '/api/service_payroll/loan/reports',
  guideId: 'loan-reports',
  catalogueBlurb:
    "Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Every figure is scoped to the borrower's employing company.",
});

export default LOAN_REPORTS_CONFIG;
