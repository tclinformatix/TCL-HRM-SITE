import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, EDIT: LIST_EDIT, DELETE: LIST_DELETE } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, SUBMIT, DELETE: DETAIL_DELETE } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Early Payouts
 * Employee self-service requests for early payout of an approved payroll run.
 */
export const MY_EARLY_PAYOUTS_CONFIG = defineModuleConfig(FEATURE_KEYS.MY_EARLY_PAYOUTS, {
  modelName: 'Early Payout Request',
  apiBasePath: '/api/service_payroll/my-payroll-payment-collection',
  hasDetailsPage: true,
  guideId: 'my-payroll-payment-collection',
  recordLabel: (row) =>
    row?.pay_period_name ? `${row.pay_period_name} Early Payout` : 'Early Payout Request',
  headerActions: [CREATE],
  listActions: [
    VIEW,
    {
      key: LIST_EDIT,
      visibleWhen: (row) => Boolean(row?.can_edit),
    },
    {
      key: LIST_DELETE,
      visibleWhen: (row) => Boolean(row?.can_delete),
    },
  ],
  extraPermissions: ['submit'],
  detailsActions: [DETAIL_EDIT, SUBMIT, DETAIL_DELETE],
  filterKeys: ['payroll_run', 'status'],
  search: {
    param: 'search',
    placeholder: 'Search by payroll run name, pay period name...',
  },
});

export default MY_EARLY_PAYOUTS_CONFIG;
