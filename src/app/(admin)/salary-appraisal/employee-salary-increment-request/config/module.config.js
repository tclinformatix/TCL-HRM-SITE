import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: My Salary Increment Requests
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_REQUEST,
  {
    modelName: 'Salary Increment Request',
    apiBasePath: '/api/salary_appraisal/salary-appraisal',
    filterKeys: ['status'],
    search: {
      param: 'search',
      placeholder: 'Search increment requests...',
    },
  }
);

export default EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG;
