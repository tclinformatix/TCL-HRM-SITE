import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const BANK_BASE_PATH = '/api/accounting/bank';
export const BANK_BRANCH_BASE_PATH = '/api/accounting/bank-branch';
export const BANK_ACCOUNT_BASE_PATH = '/api/accounting/bank-account';

export const BANK_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.BANK_MANAGEMENT,
  {
    title: 'Bank Management',
    subName: 'Accounting',
    modelName: 'Bank',
    basePath: '/accounting/bank-management',
    apiBasePath: BANK_BASE_PATH,
    companyParamKey: 'company_id',
    defaultPageSize: 10,
    recordLabel: (row) => row?.name || 'Bank',
    bulkUpload: false,
    filterKeys: ['erp_acc_bank_status'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'bank-management',
  }
);

export const BANK_ACCOUNTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.BANK_ACCOUNTS,
  {
    title: 'Bank Accounts',
    subName: 'Accounting',
    modelName: 'Bank Account',
    basePath: '/accounting/bank-management?tab=accounts',
    apiBasePath: BANK_ACCOUNT_BASE_PATH,
    companyParamKey: 'company_id',
    defaultPageSize: 10,
    recordLabel: (row) => row?.account_name || row?.account_number || 'Bank Account',
    bulkUpload: false,
    filterKeys: ['erp_acc_bank_account_status'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'bank-management',
  }
);

export default BANK_MANAGEMENT_CONFIG;
