import { defineReportConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const EMPLOYEE_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.EMPLOYEE_REPORTS,
  {
    apiBasePath: '/api/employees/reports',
    guideId: 'employee-reports',
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Each report states what it could not determine — undated joiners, employees with no reporting line — rather than leaving the gap to be read as a zero.',
  }
);

export default EMPLOYEE_REPORTS_CONFIG;
