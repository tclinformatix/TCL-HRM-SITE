import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';

export const VOUCHER_BASE_PATH = '/api/accounting/journal-entry';
export const VOUCHER_UTILS_BASE_PATH = '/api/accounting/accounting-utils/journal-entries/utils/';
export const VOUCHER_LINE_UTILS_BASE_PATH = '/api/accounting/accounting-utils/journal-lines/utils/';
export const VOUCHER_ATTACHMENTS_BASE_PATH = '/api/accounting/voucher-attachments';

export const VOUCHER_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.VOUCHER_MANAGEMENT,
  {
    title: 'Voucher Management',
    subName: 'Accounting',
    modelName: 'Voucher Entry',
    basePath: '/accounting/voucher-management',
    apiBasePath: VOUCHER_BASE_PATH,
    companyParamKey: 'company_id',
    idParam: 'entryId',
    defaultPageSize: 20,
    recordLabel: (row) => row?.doc_no || 'Voucher Entry',
    bulkUpload: false,
    filterKeys: [
      'erp_acc_voucher_journal',
      'erp_acc_voucher_status',
      'erp_acc_voucher_origin',
      'start_date',
      'end_date',
    ],
    guideFilterAliases: {
      erp_acc_voucher_journal: 'journal_id',
      erp_acc_voucher_status: 'status',
      erp_acc_voucher_origin: 'is_system_generated',
    },
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [
      LIST_ACTIONS.VIEW,
      LIST_ACTIONS.DELETE,
      LIST_ACTIONS.HISTORY,
    ],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.RESUBMIT,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REJECT,
      PERMISSIONS.OVERRIDE,
      PERMISSIONS.REVERSE,
      PERMISSIONS.EXPORT,
      PERMISSIONS.EXCEL_EXPORT,
      PERMISSIONS.BULK_UPLOAD,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'voucher-management',
  }
);

export default VOUCHER_MANAGEMENT_CONFIG;
