import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { APPROVE, REJECT, DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Automated Salary Appraisals
 * Single source of truth for module metadata, API routes, query keys, filter definitions, actions, and record labels.
 */
export const AUTOMATED_SALARY_APPRAISAL_CONFIG = defineModuleConfig(
  FEATURE_KEYS.AUTOMATED_SALARY_APPRAISAL,
  {
    modelName: 'Automated Salary Appraisal',
    recordLabel: (row) =>
      row?.employee_details
        ? `${row.employee_details.employee_full_name} (${row.employee_details.employee_id})`
        : '',
    apiBasePath: '/api/salary_appraisal/company-salary-appraisal',
    filterKeys: ['employee', 'appraisal_type', 'approval_status'],
    headerActions: [MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [APPROVE, REJECT, DELETE, DETAIL_HISTORY],
    emptyText: 'No automated appraisal records found.',
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
    guideId: 'auto-created-appraisals',
  }
);

export default AUTOMATED_SALARY_APPRAISAL_CONFIG;
