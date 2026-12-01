import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

/**
 * Module Configuration: Company Salary Appraisal Settings
 * Single source of truth for module metadata, API routes, query keys, filter definitions, actions, and record labels.
 */
const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

export const COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_SALARY_APPRAISAL_SETTINGS,
  {
    modelName: 'Salary Appraisal Setting',
    recordLabel: 'company_name',
    apiBasePath: '/api/salary_appraisal/company-salary-appraisal-settings',
    filterKeys: [],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, DELETE, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by company name...',
    },
    emptyText: 'No salary appraisal settings found.',
    guideId: 'company-salary-appraisal-settings',
  }
);


export default COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG;
