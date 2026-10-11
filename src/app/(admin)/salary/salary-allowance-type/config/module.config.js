import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Salary Allowance Types
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_ALLOWANCE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_ALLOWANCE_TYPE,
  {
    modelName: 'Salary Allowance Type',
    apiBasePath: '/api/service_payroll/allowance-types',
    isHrm: false,
    filterKeys: ['calculation_type', 'is_taxable', 'is_mandatory', 'is_active'],
    search: {
      param: 'search',
      placeholder: 'Search by allowance name or code...',
    },
  }
);

export default SALARY_ALLOWANCE_CONFIG;
