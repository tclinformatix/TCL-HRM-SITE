import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

/**
 * Module Configuration: Company Salary Appraisal Settings
 * Single source of truth for module metadata, API routes, query keys, filter definitions, actions, and record labels.
 */
export const COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_SALARY_APPRAISAL_SETTINGS,
  {
    modelName: 'Salary Appraisal Setting',
    recordLabel: 'company_name',
    apiBasePath: '/api/salary_appraisal/company-salary-appraisal-settings',
    filterKeys: [],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],

    search: {
      param: 'search',
      placeholder: 'Search by company name...',
    },
  }
);

export default COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG;
