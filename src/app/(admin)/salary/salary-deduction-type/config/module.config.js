import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Salary Deduction Types
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_DEDUCTION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_DEDUCTION_TYPE,
  {
    modelName: 'Salary Deduction Type',
    apiBasePath: '/api/service_payroll/deduction-types',
    isHrm: false,
    filterKeys: ['category', 'calculation_type', 'is_mandatory', 'is_active'],
    search: {
      param: 'search',
      placeholder: 'Search by deduction name or code...',
    },
  }
);

export default SALARY_DEDUCTION_CONFIG;
