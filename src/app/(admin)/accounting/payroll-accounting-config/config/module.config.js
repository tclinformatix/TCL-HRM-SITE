import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const PAYROLL_ACCOUNTING_BASE_PATH = '/api/accounting/payroll-accounting-config';
export const PAYROLL_COMPONENT_MAP_BASE_PATH = '/api/accounting/payroll-component-map';

export const PAYROLL_ACCOUNTING_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PAYROLL_ACCOUNTING,
  {
    title: 'Payroll Accounting',
    subName: 'Accounting',
    modelName: 'Payroll Accounting Config',
    basePath: '/accounting/payroll-accounting-config',
    apiBasePath: PAYROLL_ACCOUNTING_BASE_PATH,
    companyParamKey: 'company_id',
    bulkUpload: false,
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    guideId: 'payroll-accounting',
  }
);

export default PAYROLL_ACCOUNTING_CONFIG;
