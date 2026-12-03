import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, EXPORT, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, DELETE, HISTORY } = LIST_ACTIONS;
const {
  EDIT: DETAIL_EDIT,
  SUBMIT,
  APPROVE,
  REJECT,
  DELETE: DETAIL_DELETE,
  HISTORY: DETAIL_HISTORY,
} = DETAILS_ACTIONS;

/**
 * Module Configuration: Salary Advance Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_ADVANCE_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_ADVANCE_MANAGEMENT,
  {
    modelName: 'Salary Advance',
    apiBasePath: '/api/service_payroll/salary-advances',
    hasDetailsPage: true,
    guideId: 'salary-advance-management',
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_name || 'Salary Advance',
    headerActions: [CREATE, EXPORT, MODEL_HISTORY],
    listActions: [
      VIEW,
      {
        key: DELETE,
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
      HISTORY,
    ],
    extraPermissions: ['disburse'],
    detailsActions: [DETAIL_EDIT, SUBMIT, APPROVE, REJECT, DETAIL_DELETE, DETAIL_HISTORY],
    detailsExtraPermissions: ['disburse'],
    filterKeys: ['employee', 'status', 'pay_period', 'start_date', 'end_date'],
    search: {
      param: 'search',
      placeholder: 'Search by employee id, employee name',
    },
  }
);

export default SALARY_ADVANCE_MANAGEMENT_CONFIG;
