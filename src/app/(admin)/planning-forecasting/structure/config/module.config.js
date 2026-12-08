import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const STRUCTURE_HUB_CONFIG = defineModuleConfig(FEATURE_KEYS.PLANNING_PORTFOLIO, {
  title: 'Portfolios & Programs',
  subName: 'Planning & Forecasting',
  modelName: 'Portfolio Structure',
  basePath: '/planning-forecasting/structure',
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
  guideId: 'planning-structure',
});

export default STRUCTURE_HUB_CONFIG;
