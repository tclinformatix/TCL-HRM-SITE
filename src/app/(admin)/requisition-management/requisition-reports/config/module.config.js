import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../utils/requisitionReportApi';

export const REQUISITION_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.REQUISITION_REPORTS,
  {
    apiBasePath: REPORTS_BASE_PATH,
    guideId: 'requisition-reports',
    dependentFilterKeys: ['project'],
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Selecting a project narrows cost center and work division filters automatically.',
  }
);

export default REQUISITION_REPORTS_CONFIG;
