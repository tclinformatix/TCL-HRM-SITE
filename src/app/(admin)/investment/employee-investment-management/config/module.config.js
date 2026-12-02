import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Investment Management
 * Single source of truth for module metadata, API routes, query keys, filter definitions, actions, and record labels.
 */
export const EMPLOYEE_INVESTMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_INVESTMENT_MANAGEMENT,
  {
    modelName: 'Employee Investment',
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (${row.investment_type_display || 'Investment'})`
        : 'Employee Investment',
    apiBasePath: '/api/employee/employee/employee-investment-management',
    guideId: 'employee-investment-management',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, SUBMIT, CANCEL, DETAIL_HISTORY],
    filterKeys: ['employee', 'fiscal_year', 'declaration_status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
    emptyText: 'No investment declarations found.',
  }
);

export default EMPLOYEE_INVESTMENT_CONFIG;
