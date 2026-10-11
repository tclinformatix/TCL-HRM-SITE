import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Salary Grades
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_GRADE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_GRADE,
  {
    modelName: 'Salary Grade',
    apiBasePath: '/api/service_payroll/salary-grades',
    isHrm: false,
    filterKeys: ['is_active'],
    search: {
      param: 'search',
      placeholder: 'Search by grade name or grade code...',
    },
  }
);

export default SALARY_GRADE_CONFIG;
