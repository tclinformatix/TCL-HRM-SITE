import { defineReportConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const LEAVE_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.LEAVE_REPORTS, {
  apiBasePath: '/api/service_leave_management/reports',
  guideId: 'leave-reports',
  catalogueBlurb:
    'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. A leave request is listed when its dates overlap the period, so the leave somebody is on right now is never missing from a register.',
});

export default LEAVE_REPORTS_CONFIG;
