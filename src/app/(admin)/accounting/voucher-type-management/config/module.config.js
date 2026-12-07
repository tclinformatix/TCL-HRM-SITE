import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const VOUCHER_TYPE_BASE_PATH = '/api/accounting/journal';
export const VOUCHER_TYPE_UTILS_URL = '/api/accounting/accounting-utils/journal/utils/';

export const VOUCHER_TYPE_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.VOUCHER_TYPE_MANAGEMENT,
  {
    title: 'Voucher Type Management',
    subName: 'Accounting',
    modelName: 'Voucher Type',
    basePath: '/accounting/voucher-type-management',
    apiBasePath: VOUCHER_TYPE_BASE_PATH,
    hasDetailsPage: false,
    companyParamKey: 'company_id',
    defaultPageSize: 20,
    recordLabel: (row) => row?.name || 'Voucher Type',
    bulkUpload: false,
    filterKeys: [],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [
      LIST_ACTIONS.VIEW,
      LIST_ACTIONS.EDIT,
      LIST_ACTIONS.HISTORY,
      LIST_ACTIONS.DELETE,
    ],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search voucher type, code...',
    emptyText: 'No Voucher Types Found.',
    guideId: 'voucher-type-management',
  }
);

export default VOUCHER_TYPE_MANAGEMENT_CONFIG;
