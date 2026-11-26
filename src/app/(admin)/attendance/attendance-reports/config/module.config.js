import { defineReportConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const ATTENDANCE_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.ATTENDANCE_REPORTS,
  {
    apiBasePath: '/api/service_attendance/reports',
    guideId: 'attendance-reports',
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Working days exclude holidays, weekly offs and days with no shift assigned, and every report says how much of the period was actually recorded.',
  }
);

export default ATTENDANCE_REPORTS_CONFIG;
