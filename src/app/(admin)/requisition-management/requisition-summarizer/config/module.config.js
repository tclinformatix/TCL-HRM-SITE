import { FEATURE_KEYS, defineModuleConfig } from '@/core';

export const REQUISITION_SUMMARIZER_CONFIG = defineModuleConfig(
  FEATURE_KEYS.REQUISITION_SUMMARIZER,
  {
    title: 'Requisition Summarizer',
    modelName: 'Requisition Summary',
    apiBasePath: '/api/requisition-management/daily-requisition-summary-header',
    bulkUpload: false,
    guideId: 'requisition-summarizer',
  }
);

export const TOP_SHEET_CONFIG = defineModuleConfig(FEATURE_KEYS.TOP_SHEET, {
  title: 'Top Sheet',
  modelName: 'Top Sheet',
  apiBasePath: '/api/requisition-management/daily-requisition-summary-header',
  bulkUpload: false,
});

export default REQUISITION_SUMMARIZER_CONFIG;
