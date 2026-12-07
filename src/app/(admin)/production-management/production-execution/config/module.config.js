import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import {
  OPERATION_LOGS_BASE_PATH,
  PRODUCTION_ISSUES_BASE_PATH,
  PRODUCTION_RECEIPTS_BASE_PATH,
} from '@/components/production/productionApi';

export const PRODUCTION_EXECUTION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PRODUCTION_EXECUTION,
  {
    title: 'Production Execution',
    subName: 'Production Management',
    modelName: 'Production Execution',
    signatoryModelName: 'productionreceipt',
    apiBasePath: PRODUCTION_RECEIPTS_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) =>
      row?.receipt_no || row?.issue_no || row?.log_no || 'Record',
    bulkUpload: false,
    filterKeys: ['erp_prod_issue_kind', 'erp_prod_issue_status'],
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [DETAILS_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.QC,
      PERMISSIONS.CANCEL,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search number or order…',
    emptyText: 'No Execution Records Found.',
    guideId: 'production-execution',
    detailGuideId: 'production-execution/detail',
  }
);

export const EXECUTION_VIEW_CONFIGS = {
  issues: defineModuleConfig(FEATURE_KEYS.PRODUCTION_EXECUTION, {
    ...PRODUCTION_EXECUTION_CONFIG,
    modelName: 'Production Issue',
    apiBasePath: PRODUCTION_ISSUES_BASE_PATH,
    filterKeys: ['erp_prod_issue_kind', 'erp_prod_issue_status'],
    emptyText: 'No Issues Found.',
  }),
  logs: defineModuleConfig(FEATURE_KEYS.PRODUCTION_EXECUTION, {
    ...PRODUCTION_EXECUTION_CONFIG,
    modelName: 'Operation Log',
    apiBasePath: OPERATION_LOGS_BASE_PATH,
    filterKeys: ['erp_prod_log_status'],
    emptyText: 'No Logs Found.',
  }),
  receipts: defineModuleConfig(FEATURE_KEYS.PRODUCTION_EXECUTION, {
    ...PRODUCTION_EXECUTION_CONFIG,
    modelName: 'Production Receipt',
    apiBasePath: PRODUCTION_RECEIPTS_BASE_PATH,
    filterKeys: ['erp_prod_receipt_status'],
    emptyText: 'No Receipts Found.',
  }),
};

export default PRODUCTION_EXECUTION_CONFIG;
