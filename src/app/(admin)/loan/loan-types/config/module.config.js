import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { LIST_ACTIONS, DETAILS_ACTIONS, HEADER_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Loan Types
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const LOAN_TYPES_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LOAN_TYPE,
  {
    modelName: 'Loan Type',
    recordLabel: (row) => row?.loan_name || 'Loan Type',
    apiBasePath: '/api/service_payroll/loan-types',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: [
      'repayment_type',
      'max_loan_calculation_type',
      'interest_method',
      'allow_multiple',
      'is_active',
    ],
    search: {
      param: 'search',
      placeholder: 'Search by name or code...',
    },
    defaultPageSize: 20,
    bulkUpload: false,
    emptyText: 'No loan types found.',
    guideId: 'loan-types',
  }
);

export default LOAN_TYPES_CONFIG;
