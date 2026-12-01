import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL } = DETAILS_ACTIONS;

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
    headerActions: [CREATE],
    listActions: [VIEW],
    detailsActions: [EDIT, SUBMIT, CANCEL],
    guideId: 'employee-salary-increment-request',
  }
);

export default EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG;
