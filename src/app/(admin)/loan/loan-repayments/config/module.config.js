import { defineModuleConfig, FEATURE_KEYS } from '@/core';
import { LIST_ACTIONS, HEADER_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW } = LIST_ACTIONS;

/**
 * Module Configuration: Loan Repayments (Archetype B — Modal Quick View)
 * Repayments are immutable full-balance settlements; update and delete are disabled.
 */
export const LOAN_REPAYMENTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LOAN_REPAYMENT,
  {
    queryKey: 'loan-repayments',
    modelName: 'Loan Repayment',
    recordLabel: (row) => row?.employee_full_name || row?.employee_id || 'Loan Repayment',
    apiBasePath: '/api/service_payroll/loan-repayments',
    actions: ['view', 'create'],
    listPermissions: ['view', 'create'],
    headerActions: [CREATE],
    listActions: [VIEW],
    isNavigation: false,
    hasDetailsPage: false,
    requireCompany: false,
    bulkUpload: false,
    defaultPageSize: 10,
    defaultCollapsedFilters: false,
    createLabel: 'Record Full Repayment',
    guideId: 'loan-repayments',
    search: {
      param: 'search',
      placeholder: 'Search by employee name, ID, or loan type...',
    },
    emptyText: 'No loan repayments found.',
  }
);

export default LOAN_REPAYMENTS_CONFIG;
