import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const EFT_BASE_PATH = '/api/accounting/eft';
export const EFT_UTILS_URL = '/api/accounting/eft/utils/';

export const ELECTRONIC_BANKING_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ELECTRONIC_BANKING,
  {
    title: 'Electronic Banking',
    subName: 'Accounting',
    modelName: 'EFT Instruction',
    basePath: '/accounting/electronic-banking',
    apiBasePath: EFT_BASE_PATH,
    hasDetailsPage: false,
    companyParamKey: 'company_id',
    defaultPageSize: 20,
    recordLabel: (row) => row?.file_ref || 'EFT Instruction',
    bulkUpload: false,
    filterKeys: ['erp_acc_eft_status'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.GENERATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.REJECT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    tableTitle: 'EFT Instructions',
    titleIcon: 'solar:card-transfer-broken',
    searchPlaceholder: 'Search by File Ref, Settlement Ref, Channel...',
    emptyText: 'No EFT Instructions Found.',
    guideId: 'electronic-banking',
  }
);

export default ELECTRONIC_BANKING_CONFIG;
