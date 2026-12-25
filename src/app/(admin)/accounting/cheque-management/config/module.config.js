import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const CHEQUE_BASE_PATH = '/api/accounting/cheque';
export const CHEQUE_BOOK_BASE_PATH = '/api/accounting/cheque-book';
export const DEPOSIT_SLIP_BASE_PATH = '/api/accounting/deposit-slip';
export const PRINT_TEMPLATE_BASE_PATH = '/api/accounting/cheque-print-template';

export const CHEQUE_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CHEQUE_MANAGEMENT,
  {
    title: 'Cheque Management',
    subName: 'Accounting',
    modelName: 'Cheque',
    basePath: '/accounting/cheque-management',
    apiBasePath: CHEQUE_BASE_PATH,
    companyParamKey: 'company_id',
    defaultPageSize: 20,
    recordLabel: (row) => row?.cheque_number || 'Cheque',
    bulkUpload: false,
    filterKeys: ['erp_acc_cheque_direction', 'erp_acc_cheque_status'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.POST,
      PERMISSIONS.CANCEL,
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'cheque-management',
  }
);

export const PDC_REGISTER_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PDC_REGISTER,
  {
    title: 'PDC Register',
    subName: 'Accounting',
    modelName: 'PDC Cheque',
    basePath: '/accounting/cheque-management?tab=pdc',
    apiBasePath: CHEQUE_BASE_PATH,
    companyParamKey: 'company_id',
    defaultPageSize: 20,
    recordLabel: (row) => row?.cheque_number || 'PDC Cheque',
    bulkUpload: false,
    filterKeys: ['erp_acc_cheque_direction'],
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.POST,
      PERMISSIONS.CANCEL,
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'cheque-management',
  }
);

export const CHEQUE_BOOK_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CHEQUE_BOOK,
  {
    title: 'Cheque Books',
    subName: 'Accounting',
    modelName: 'Cheque Book',
    basePath: '/accounting/cheque-management?tab=books',
    apiBasePath: CHEQUE_BOOK_BASE_PATH,
    companyParamKey: 'company_id',
    defaultPageSize: 20,
    recordLabel: (row) => row?.cheque_book_no || 'Cheque Book',
    bulkUpload: false,
    filterKeys: ['erp_acc_cheque_book_status'],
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
    guideId: 'cheque-management',
  }
);

export const DEPOSIT_SLIP_CONFIG = defineModuleConfig(
  FEATURE_KEYS.DEPOSIT_SLIP,
  {
    title: 'Deposit Slips',
    subName: 'Accounting',
    modelName: 'Deposit Slip',
    basePath: '/accounting/cheque-management?tab=slips',
    apiBasePath: DEPOSIT_SLIP_BASE_PATH,
    companyParamKey: 'company_id',
    defaultPageSize: 20,
    recordLabel: (row) => row?.slip_number || 'Deposit Slip',
    bulkUpload: false,
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'cheque-management',
  }
);

export const PRINT_TEMPLATES_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PRINT_TEMPLATES,
  {
    title: 'Print Templates',
    subName: 'Accounting',
    modelName: 'Cheque Print Template',
    basePath: '/accounting/cheque-management?tab=templates',
    apiBasePath: PRINT_TEMPLATE_BASE_PATH,
    companyParamKey: 'company_id',
    defaultPageSize: 20,
    recordLabel: (row) => row?.name || 'Template',
    bulkUpload: false,
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'cheque-management',
  }
);

export default CHEQUE_MANAGEMENT_CONFIG;
