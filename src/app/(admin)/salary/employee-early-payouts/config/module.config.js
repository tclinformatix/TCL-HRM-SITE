import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, DELETE: LIST_DELETE, HISTORY } = LIST_ACTIONS;
const {
  EDIT: DETAIL_EDIT,
  SUBMIT,
  DELETE: DETAIL_DELETE,
  HISTORY: DETAIL_HISTORY,
} = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Early Payouts
 * HR administration for employee early payout (payroll payment collection) requests.
 */
export const EMPLOYEE_EARLY_PAYOUTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_EARLY_PAYOUTS,
  {
    modelName: 'Early Payout Request',
    apiBasePath: '/api/service_payroll/payroll-payment-collection',
    hasDetailsPage: true,
    guideId: 'employee-payroll-payment-collection-request',
    recordLabel: (row) =>
      row?.employee_name ||
      row?.employee_details?.employee_full_name ||
      row?.pay_period_name ||
      'Early Payout Request',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      VIEW,
      HISTORY,
      {
        key: LIST_DELETE,
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
    ],
    detailsActions: [DETAIL_EDIT, SUBMIT, DETAIL_DELETE, DETAIL_HISTORY],
    detailsExtraPermissions: ['mark-as-pay'],
    filterKeys: ['payroll_run', 'payroll_run_employee', 'status'],
    guideFilterAliases: {
      payroll_run_employee: 'employee',
    },
    search: {
      param: 'search',
      placeholder: 'Search by employee name, ID, payroll run name, pay period name',
    },
  }
);

export default EMPLOYEE_EARLY_PAYOUTS_CONFIG;
