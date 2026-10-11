import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Automated Salary Appraisals
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const AUTOMATED_SALARY_APPRAISAL_CONFIG = defineModuleConfig(
  FEATURE_KEYS.AUTOMATED_SALARY_APPRAISAL,
  {
    modelName: 'Automated Salary Appraisal',
    apiBasePath: '/api/salary_appraisal/company-salary-appraisal',
    filterKeys: ['employee', 'appraisal_type', 'approval_status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default AUTOMATED_SALARY_APPRAISAL_CONFIG;
