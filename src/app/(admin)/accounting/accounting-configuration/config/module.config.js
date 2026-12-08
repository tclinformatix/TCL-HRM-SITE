import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const ACCOUNTING_CONFIGURATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
  {
    title: 'Accounting Configuration',
    subName: 'Accounting',
    modelName: 'Accounting Configuration',
    basePath: '/accounting/accounting-configuration',
    apiBasePath: '/api/accounting/configuration',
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
    guideId: 'accounting-configuration',
  }
);

export default ACCOUNTING_CONFIGURATION_CONFIG;
