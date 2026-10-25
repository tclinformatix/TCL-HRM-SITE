import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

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
    requireCompany: false,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || 'Salary Increment Request',
    createLabel: 'New Increment Request',
    emptyText: 'No salary increment requests found.',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, SUBMIT, CANCEL, DETAIL_HISTORY],
  }
);

export default EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG;
