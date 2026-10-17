import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: My Investment Requests
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const MY_INVESTMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_INVESTMENT_REQUEST,
  {
    modelName: 'Investment Request',
    apiBasePath: '/api/employee/employee/employee-investment-requests',
    headerActions: [CREATE],
    listActions: [VIEW, HISTORY],
    filterKeys: ['fiscal_year', 'investment_type', 'declaration_status'],
    search: {
      param: 'search',
      placeholder: 'Search investment requests...',
    },
  }
);

export default MY_INVESTMENT_CONFIG;
