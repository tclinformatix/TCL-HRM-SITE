import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Employee Salary Appraisal Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const HR_SALARY_APPRAISAL_CONFIG = defineModuleConfig(
  FEATURE_KEYS.HR_SALARY_APPRAISAL,
  {
    modelName: 'Salary Appraisal',
    apiBasePath: '/api/salary_appraisal/hr-salary-appraisal',
    filterKeys: ['employee', 'appraisal_type', 'approval_status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default HR_SALARY_APPRAISAL_CONFIG;
