import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Company Salary Appraisal Settings
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_SALARY_APPRAISAL_SETTINGS,
  {
    modelName: 'Salary Appraisal Setting',
    apiBasePath: '/api/salary_appraisal/company-salary-appraisal-settings',
    filterKeys: [],
    search: {
      param: 'search',
      placeholder: 'Search by company name...',
    },
  }
);

export default COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG;
