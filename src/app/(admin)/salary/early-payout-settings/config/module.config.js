import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Early Payout Settings (Payroll Payment Collection Settings)
 * Single source of truth for module metadata, API routes, and query keys.
 */
export const EARLY_PAYOUT_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PAYROLL_PAYMENT_COLLECTION_SETTINGS,
  {
    modelName: 'Early Payout Settings',
    apiBasePath: '/api/service_payroll/payroll-payment-collection/settings',
    actions: ['view', 'create', 'update', 'delete'],
    guideId: 'payroll-payment-collection-settings',
  }
);

export default EARLY_PAYOUT_SETTINGS_CONFIG;
