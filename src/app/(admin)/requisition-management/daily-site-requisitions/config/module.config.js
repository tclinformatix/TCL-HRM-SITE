import { FEATURE_KEYS, defineModuleConfig } from '@/core';

export const DAILY_SITE_REQUISITIONS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.DAILY_SITE_REQUISITIONS,
  {
    title: 'Daily Site Requisitions',
    modelName: 'Daily Site Requisition',
    apiBasePath: '/api/requisition-management/daily-requisition-summary-line-item',
    bulkUpload: false,
    guideId: 'daily-site-requisitions',
  }
);

export default DAILY_SITE_REQUISITIONS_CONFIG;
