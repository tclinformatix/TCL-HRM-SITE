import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const PAYMENT_BASE_PATH = '/api/accounting/payment';
export const PAYMENT_LOOKUPS_BASE_PATH = '/api/accounting/payment/lookups';

export const PAYMENT_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PAYMENT_MANAGEMENT,
  {
    title: 'Payments',
    subName: 'Accounting',
    modelName: 'Payment',
    basePath: '/accounting/payment-management',
    apiBasePath: PAYMENT_BASE_PATH,
    companyParamKey: 'company',
    idParam: 'paymentId',
    defaultPageSize: 20,
    recordLabel: (row) => row?.payment_no || 'Payment',
    bulkUpload: false,
    filterKeys: [
      'erp_acc_payment_status',
      'erp_acc_payment_type',
      'date_from',
      'date_to',
    ],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REJECT,
      PERMISSIONS.RELEASE,
      PERMISSIONS.POST,
      PERMISSIONS.CANCEL,
      PERMISSIONS.REVERSE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'payment-management',
  }
);

export default PAYMENT_MANAGEMENT_CONFIG;
