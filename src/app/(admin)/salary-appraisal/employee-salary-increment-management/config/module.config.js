import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Employee Salary Increment Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_SALARY_INCREMENT_MANAGEMENT,
  {
    modelName: 'Salary Increment',
    apiBasePath: '/api/salary_appraisal/salary-increment-management',
    filterKeys: ['employee', 'status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG;
