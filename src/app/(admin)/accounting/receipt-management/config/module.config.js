import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const RECEIPT_BASE_PATH = '/api/accounting/receipt';

export const RECEIPT_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RECEIPT_MANAGEMENT,
  {
    title: 'Receipts',
    subName: 'Accounting',
    modelName: 'Receipt',
    basePath: '/accounting/receipt-management',
    apiBasePath: RECEIPT_BASE_PATH,
    companyParamKey: 'company',
    idParam: 'receiptId',
    defaultPageSize: 20,
    recordLabel: (row) => row?.receipt_no || 'Receipt',
    bulkUpload: false,
    filterKeys: [
      'erp_acc_receipt_status',
      'erp_acc_receipt_type',
      'date_from',
      'date_to',
    ],
    headerActions: [HEADER_ACTIONS.CREATE],
    listActions: [],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.ALLOCATE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REJECT,
      PERMISSIONS.POST,
      PERMISSIONS.CANCEL,
      PERMISSIONS.REVERSE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'receipt-management',
  }
);

export default RECEIPT_MANAGEMENT_CONFIG;
