import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Bonus Records
 * Archetype A: Full Lifecycle & Workflow Module.
 * Automatically inherits title, category, basePath, permissions, and queryKey
 * from central FEATURES_REGISTRY.
 */
export const BONUS_RECORD_CONFIG = defineModuleConfig(FEATURE_KEYS.BONUS_RECORD, {
  modelName: 'Bonus Record',
  apiBasePath: '/api/service_payroll/bonus-records',
  filterKeys: ['employee', 'bonus_type', 'pay_period', 'status'],
  extraFilterKeys: ['bonus_date_from', 'bonus_date_to'],
  search: {
    param: 'search',
    placeholder: 'Search by employee name or ID...',
  },
});

export default BONUS_RECORD_CONFIG;
