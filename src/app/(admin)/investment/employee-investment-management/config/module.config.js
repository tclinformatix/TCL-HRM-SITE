import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Employee Investment Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const EMPLOYEE_INVESTMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_INVESTMENT_MANAGEMENT,
  {
    modelName: 'Employee Investment',
    apiBasePath: '/api/employee/employee/employee-investment-management',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    filterKeys: ['employee', 'fiscal_year', 'declaration_status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default EMPLOYEE_INVESTMENT_CONFIG;
