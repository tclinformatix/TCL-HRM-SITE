import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { LIST_ACTIONS } from '@/core';

const { VIEW, DELETE, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Loan Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const LOAN_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LOAN_MANAGEMENT,
  {
    modelName: 'Loan',
    apiBasePath: '/api/service_payroll/loan',
    listActions: [
      VIEW,
      {
        key: DELETE,
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
      HISTORY,
    ],
    filterKeys: ['employee', 'status', 'loan_type', 'pay_period'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name, loan type name, loan type code, employee id',
    },
  }
);

export default LOAN_MANAGEMENT_CONFIG;
