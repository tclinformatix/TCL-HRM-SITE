import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, EDIT: LIST_EDIT, DELETE: LIST_DELETE } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, SUBMIT, DELETE: DETAIL_DELETE } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Loans
 * Single source of truth for self-service loan applications, portfolio, and repayment schedules.
 */
export const MY_LOANS_CONFIG = defineModuleConfig(FEATURE_KEYS.MY_LOANS, {
  modelName: 'My Loan',
  apiBasePath: '/api/service_payroll/loan/employee',
  hasDetailsPage: true,
  headerActions: [CREATE],
  listActions: [VIEW, LIST_EDIT, LIST_DELETE],
  extraPermissions: ['submit'],
  detailsActions: [DETAIL_EDIT, SUBMIT, DETAIL_DELETE],
  filterKeys: ['loan_type', 'status'],
  search: {
    param: 'search',
    placeholder: 'Search your loan requests...',
  },
});

export default MY_LOANS_CONFIG;
