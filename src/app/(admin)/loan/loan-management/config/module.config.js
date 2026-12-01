import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { LIST_ACTIONS, DETAILS_ACTIONS, HEADER_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, DELETE: LIST_DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Loan Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const LOAN_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LOAN_MANAGEMENT,
  {
    modelName: 'Loan',
    recordLabel: (row) => row?.employee_details?.employee_full_name || 'Loan Request',
    apiBasePath: '/api/service_payroll/loan',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      VIEW,
      {
        key: LIST_DELETE,
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
      LIST_HISTORY,
    ],
    extraPermissions: ['disburse'],
    detailsActions: [
      EDIT,
      {
        key: DETAIL_DELETE,
        visibleWhen: (record) => Boolean(record?.can_delete),
      },
      DETAIL_HISTORY,
    ],
    detailsExtraPermissions: ['disburse', 'export'],
    filterKeys: ['employee', 'status', 'loan_type', 'pay_period', 'start_date', 'end_date'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name, loan type name, loan type code, employee id',
    },
    emptyText: 'No loans found.',
    guideId: 'loan-management',
  }
);

export default LOAN_MANAGEMENT_CONFIG;
