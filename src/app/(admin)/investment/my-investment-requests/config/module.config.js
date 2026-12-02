import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Investment Requests
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const MY_INVESTMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_INVESTMENT_REQUEST,
  {
    modelName: 'Investment Request',
    recordLabel: 'investment_type_display',
    apiBasePath: '/api/employee/employee/employee-investment-requests',
    guideId: 'employee-investment-request',
    headerActions: [CREATE],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, SUBMIT, CANCEL, DETAIL_HISTORY],
    filterKeys: ['fiscal_year', 'investment_type', 'declaration_status'],
    search: {
      param: 'search',
      placeholder: 'Search investment requests...',
    },
    emptyText: 'No investment requests found.',
  }
);

export default MY_INVESTMENT_CONFIG;
