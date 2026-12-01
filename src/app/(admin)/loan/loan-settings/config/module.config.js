import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Loan Settings
 * Single source of truth for module metadata, API routes, and query keys.
 */
export const LOAN_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LOAN_SETTING,
  {
    modelName: 'Loan Settings',
    apiBasePath: '/api/service_payroll/loan/settings',
    actions: ['view', 'create', 'update', 'delete'],
    guideId: 'loan-settings',
  }
);

export default LOAN_SETTINGS_CONFIG;
