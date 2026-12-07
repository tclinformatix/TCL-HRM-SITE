import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';
import { PRODUCTION_CONFIG_BASE_PATH } from '@/components/production/productionApi';

export const PRODUCTION_CONFIGURATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PRODUCTION_CONFIGURATION,
  {
    title: 'Production Configuration',
    subName: 'Production Management',
    modelName: 'Production Configuration',
    apiBasePath: PRODUCTION_CONFIG_BASE_PATH,
    companyParamKey: 'company',
    hasDetailsPage: false,
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.UPDATE,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'production-configuration',
  }
);

export default PRODUCTION_CONFIGURATION_CONFIG;
