import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';
import { SALES_CONFIG_BASE_PATH } from '../utils/salesConfigApi';

export const SALES_CONFIGURATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALES_CONFIGURATION,
  {
    title: 'Sales Configuration',
    subName: 'Sales Management',
    modelName: 'Sales Configuration',
    apiBasePath: SALES_CONFIG_BASE_PATH,
    companyParamKey: 'company',
    hasDetailsPage: false,
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.UPDATE,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'sales-configuration',
  }
);

export default SALES_CONFIGURATION_CONFIG;
