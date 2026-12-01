import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Salary Allowance Types
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_ALLOWANCE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_ALLOWANCE_TYPE,
  {
    modelName: 'Salary Allowance Type',
    apiBasePath: '/api/service_payroll/allowance-types',
    hasDetailsPage: false,
    recordLabel: 'allowance_name',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, EDIT, HISTORY, DELETE],
    filterKeys: ['calculation_type', 'is_taxable', 'is_mandatory', 'is_active'],
    defaultCollapsedFilters: true,
    search: {
      param: 'search',
      placeholder: 'Search by allowance name or code...',
    },
    emptyText: 'No salary allowance types found.',
    guideId: 'salary-allowance-type',
  }
);

export default SALARY_ALLOWANCE_CONFIG;
