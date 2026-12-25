import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const RECONCILIATION_BASE_PATH = '/api/accounting/reconciliation';

export const BANK_RECONCILIATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.BANK_RECONCILIATION,
  {
    title: 'Bank Reconciliation',
    subName: 'Accounting',
    modelName: 'Bank Reconciliation',
    basePath: '/accounting/bank-reconciliation',
    apiBasePath: RECONCILIATION_BASE_PATH,
    companyParamKey: 'company_id',
    bulkUpload: false,
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.IMPORT,
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'bank-reconciliation',
  }
);

export const RECONCILE_ENTRY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RECONCILE_ENTRY,
  {
    title: 'Reconcile Entry',
    subName: 'Accounting',
    modelName: 'Reconcile Entry',
    basePath: '/accounting/bank-reconciliation?tab=manual',
    apiBasePath: RECONCILIATION_BASE_PATH,
    companyParamKey: 'company_id',
    bulkUpload: false,
    filterKeys: ['from_date', 'to_date'],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
    ],
    guideId: 'bank-reconciliation',
  }
);

export const BANK_STATEMENTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.BANK_STATEMENTS,
  {
    title: 'Bank Statements',
    subName: 'Accounting',
    modelName: 'Bank Statement',
    basePath: '/accounting/bank-reconciliation?tab=statements',
    apiBasePath: RECONCILIATION_BASE_PATH,
    companyParamKey: 'company_id',
    bulkUpload: false,
    filterKeys: ['erp_acc_statement_status'],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.IMPORT,
      PERMISSIONS.EXPORT,
      PERMISSIONS.DELETE,
    ],
    guideId: 'bank-reconciliation',
  }
);

export const RECONCILIATIONS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RECONCILIATIONS,
  {
    title: 'Reconciliations',
    subName: 'Accounting',
    modelName: 'Reconciliation',
    basePath: '/accounting/bank-reconciliation?tab=recons',
    apiBasePath: RECONCILIATION_BASE_PATH,
    companyParamKey: 'company_id',
    bulkUpload: false,
    filterKeys: ['erp_acc_recon_status'],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
    ],
    guideId: 'bank-reconciliation',
  }
);

export default BANK_RECONCILIATION_CONFIG;
