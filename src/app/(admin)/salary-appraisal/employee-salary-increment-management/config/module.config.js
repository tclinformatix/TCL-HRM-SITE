import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Salary Increment Management
 * Single source of truth for module metadata, API routes, query keys, filter definitions, actions, and record labels.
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
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_details?.employee_id ||
      'Salary Increment Request',
    createLabel: 'New Increment',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, SUBMIT, CANCEL, DETAIL_HISTORY],
  }
);

export default EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG;
