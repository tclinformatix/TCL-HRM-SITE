import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const RESOURCE_POOL_CONFIG = defineModuleConfig(FEATURE_KEYS.RESOURCE_PLANNING, {
  title: 'Resource Pool',
  subName: 'Planning & Forecasting',
  modelName: 'Resource Pool',
  basePath: '/planning-forecasting/resources',
  companyParamKey: 'company_id',
  bulkUpload: false,
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  guideId: 'resource-planning',
});

export default RESOURCE_POOL_CONFIG;
