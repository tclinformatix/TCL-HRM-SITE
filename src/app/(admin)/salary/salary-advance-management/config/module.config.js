import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { LIST_ACTIONS } from '@/core';

const { VIEW, DELETE, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Salary Advance Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_ADVANCE_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_ADVANCE_MANAGEMENT,
  {
    modelName: 'Salary Advance',
    apiBasePath: '/api/service_payroll/salary-advances',
    listActions: [
      VIEW,
      {
        key: DELETE,
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
      HISTORY,
    ],
    filterKeys: ['employee', 'status', 'pay_period'],
    extraFilterKeys: ['start_date', 'end_date'],
    search: {
      param: 'search',
      placeholder: 'Search by employee id, employee name',
    },
  }
);

export default SALARY_ADVANCE_MANAGEMENT_CONFIG;
