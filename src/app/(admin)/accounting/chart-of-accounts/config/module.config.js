import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const ACCOUNT_BASE_PATH = '/api/accounting/account';
export const ACCOUNT_UTILS_URL = '/api/accounting/accounting-utils/account/utils/';

export const CHART_OF_ACCOUNTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CHART_OF_ACCOUNTS,
  {
    title: 'Chart of Accounts',
    subName: 'Accounting',
    modelName: 'Chart of Accounts Configuration',
    basePath: '/accounting/chart-of-accounts',
    apiBasePath: ACCOUNT_BASE_PATH,
    companyParamKey: 'company_uuid',
    bulkUpload: false,
    filterKeys: ['erp_acc_coa_type'],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.ACCOUNT_CODE_EDIT,
      PERMISSIONS.EXPORT,
      PERMISSIONS.EXPORT_JSON,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'chart-of-accounts',
  }
);

export default CHART_OF_ACCOUNTS_CONFIG;
