import { defineReportConfig, FEATURE_KEYS } from '@/core';

const EMERGENCY_REPORT_SLUG = 'emergency-payout-register';

export const EMERGENCY_PAYOUT_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.EMERGENCY_ADVANCE_PAYOUT,
  {
    title: 'Emergency Payout Reports',
    subName: 'Emergency Advance & Early Payouts',
    basePath: '/salary/emergency-advance-payouts/reports',
    apiBasePath: '/api/service_payroll/salary-advances/reports',
    companyNameKey: 'name',
    guideId: 'emergency-payout-reports',
    reportFilter: (report) => report.slug === EMERGENCY_REPORT_SLUG,
    catalogueBlurb:
      'Filter by status, route, pay period, employee or department and a date range, review on screen, then open the PDF or download the Excel workbook.',
  }
);

export default EMERGENCY_PAYOUT_REPORTS_CONFIG;
