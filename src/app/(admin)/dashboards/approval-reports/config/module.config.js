import { defineReportConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const APPROVAL_REPORTS_CONFIG = defineReportConfig(FEATURE_KEYS.APPROVAL_REPORTS, {
  title: 'Approval Reports',
  subName: 'Dashboards',
  basePath: '/dashboards/approval-reports',
  apiBasePath: '/api/dashboard/reports',
  guideId: 'approval-reports',
  companyNameKey: 'name',
  catalogueBlurb:
    'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. One approval can be waiting on several people at once, so the per-approver figures add up to more than the pending total — both are shown.',
});

export default APPROVAL_REPORTS_CONFIG;
