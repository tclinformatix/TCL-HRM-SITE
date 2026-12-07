import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';
import { REVENUE_BASE_PATH } from '../../_shared/salesO2cApi';

export const REVENUE_CONFIG = defineModuleConfig(FEATURE_KEYS.REVENUE, {
  title: 'Revenue',
  subName: 'Sales Management',
  modelName: 'Revenue',
  apiBasePath: REVENUE_BASE_PATH,
  companyParamKey: 'company',
  hasDetailsPage: false,
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.APPROVE,
    PERMISSIONS.REVERSE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  guideId: 'revenue',
});

export default REVENUE_CONFIG;
