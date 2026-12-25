import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const CONSTRUCTION_HUB_CONFIG = defineModuleConfig(FEATURE_KEYS.CONSTRUCTION_CONTRACT, {
  title: 'Construction & WIP',
  subName: 'Planning & Forecasting',
  modelName: 'Construction & WIP',
  basePath: '/planning-forecasting/construction',
  companyParamKey: 'company_id',
  bulkUpload: false,
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.APPROVE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  guideId: 'construction-hub',
});

export default CONSTRUCTION_HUB_CONFIG;
