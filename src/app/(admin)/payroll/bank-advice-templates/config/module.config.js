import { FEATURE_KEYS } from '@/core';

/**
 * Bank advice templates remain gated on `payroll-settings` — a layout is a
 * company-wide configuration decision rather than a monthly disbursement action.
 */
export const BANK_ADVICE_TEMPLATES_CONFIG = {
  featureName: FEATURE_KEYS.PAYROLL_SETTINGS,
  queryKey: 'bank-advice-templates',
  title: 'Bank Advice Templates',
  modelName: 'Bank Advice Template',
  subName: 'Bank Advice',
  icon: 'solar:document-add-broken',
  basePath: '/payroll/bank-advice-templates',
  apiBasePath: '/api/service_payroll/payroll/bank-advice-templates',
  actions: ['view', 'create', 'update', 'delete'],
};

export default BANK_ADVICE_TEMPLATES_CONFIG;
