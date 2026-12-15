import { defineReportConfig, FEATURE_KEYS } from '@/core'

export const SALARY_ADVANCE_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.SALARY_ADVANCE_REPORTS,
  {
    apiBasePath: '/api/service_payroll/salary-advances/reports',
    guideId: 'salary-advance-reports',
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook.',
  }
);

export default SALARY_ADVANCE_REPORTS_CONFIG;
