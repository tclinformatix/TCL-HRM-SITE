import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const CASH_MANAGEMENT_BASE_PATH = '/api/accounting/cash-management';

export const CASH_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CASH_MANAGEMENT,
  {
    title: 'Cash Management',
    subName: 'Accounting',
    modelName: 'Restricted Cash Tag',
    basePath: '/accounting/cash-management',
    apiBasePath: CASH_MANAGEMENT_BASE_PATH,
    hasDetailsPage: false,
    companyParamKey: 'company_id',
    rowKey: 'bank_account',
    defaultPageSize: 20,
    recordLabel: (row) => row?.bank_name || row?.account_name || 'Bank Account',
    bulkUpload: false,
    filterKeys: [],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.UPDATE,
      PERMISSIONS.RELEASE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    tableTitle: 'Cash Position',
    titleIcon: 'solar:wallet-money-broken',
    emptyText: 'No Cash Positions Found.',
    guideId: 'cash-management',
  }
);

export default CASH_MANAGEMENT_CONFIG;
