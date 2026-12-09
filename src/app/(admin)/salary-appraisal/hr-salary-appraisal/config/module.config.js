import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY, EXPORT, EXCEL_EXPORT } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { SUBMIT, EDIT, DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Salary Appraisal Management
 * Single source of truth for module metadata, API routes, query keys, filter definitions, actions, and record labels.
 */
export const HR_SALARY_APPRAISAL_CONFIG = defineModuleConfig(
  FEATURE_KEYS.HR_SALARY_APPRAISAL,
  {
    modelName: 'Employee Promotion and Appraisal',
    apiBasePath: '/api/salary_appraisal/hr-salary-appraisal',
    filterKeys: ['employee', 'action_type', 'appraisal_type', 'hr_salary_appraisal_status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (${row.employee_details.employee_id || ''})`
        : 'Promotion / Appraisal',
    createLabel: 'New Promotion / Appraisal',
    emptyText: 'No promotion or appraisal records found.',
    headerActions: [CREATE, EXPORT, EXCEL_EXPORT, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [SUBMIT, EDIT, DELETE, DETAIL_HISTORY],
    guideId: 'hr-salary-appraisal',
  }
);


export default HR_SALARY_APPRAISAL_CONFIG;

