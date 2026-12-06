import { defineReportConfig, FEATURE_KEYS } from '@/core';
import { REPORTS_BASE_PATH } from '../utils/inventoryReportApi';

export const INVENTORY_REPORTS_CONFIG = defineReportConfig(
  FEATURE_KEYS.INVENTORY_REPORTS,
  {
    apiBasePath: REPORTS_BASE_PATH,
    guideId: 'inventory-reports',
    dependentFilterKeys: ['project', 'project_id'],
    catalogueBlurb:
      'Pick a report to set its filters, review it on screen, then open the PDF or download the Excel workbook. Selecting a project narrows the warehouse filter automatically.',
  }
);

export default INVENTORY_REPORTS_CONFIG;
