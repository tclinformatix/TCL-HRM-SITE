import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Bonus Types
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const BONUS_TYPES_CONFIG = defineModuleConfig(
  FEATURE_KEYS.BONUS_TYPE,
  {
    modelName: 'Bonus Type',
    apiBasePath: '/api/service_payroll/bonus-types',
    filterKeys: ['calculation_type', 'is_taxable', 'is_recurring', 'is_active'],
    search: {
      param: 'search',
      placeholder: 'Search by bonus name or code...',
    },
  }
);

export default BONUS_TYPES_CONFIG;
