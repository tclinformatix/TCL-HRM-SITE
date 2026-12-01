import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Salary Deduction Types
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_DEDUCTION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_DEDUCTION_TYPE,
  {
    modelName: 'Salary Deduction Type',
    apiBasePath: '/api/service_payroll/deduction-types',
    hasDetailsPage: false,
    recordLabel: 'deduction_name',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, EDIT, HISTORY, DELETE],
    filterKeys: ['category', 'calculation_type', 'is_mandatory', 'is_active'],
    defaultCollapsedFilters: true,
    search: {
      param: 'search',
      placeholder: 'Search by deduction name or code...',
    },
    emptyText: 'No salary deduction types found.',
    guideId: 'salary-deduction-type',
  }
);

export default SALARY_DEDUCTION_CONFIG;
