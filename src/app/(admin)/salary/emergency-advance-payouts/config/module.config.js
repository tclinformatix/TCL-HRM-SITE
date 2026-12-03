import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT: LIST_EDIT, DELETE: LIST_DELETE, HISTORY } = LIST_ACTIONS;
const {
  EDIT: DETAIL_EDIT,
  DELETE: DETAIL_DELETE,
  HISTORY: DETAIL_HISTORY,
} = DETAILS_ACTIONS;

/**
 * Module Configuration: Emergency Advance & Early Payouts
 * Register of emergency pre-payday payout requests resolved via payroll or salary advance.
 */
export const EMERGENCY_ADVANCE_PAYOUT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMERGENCY_ADVANCE_PAYOUT,
  {
    modelName: 'Emergency Request',
    apiBasePath: '/api/service_payroll/emergency-advance-payouts',
    hasDetailsPage: true,
    guideId: 'emergency-advance-payout',
    recordLabel: (row) =>
      row?.employee_name ? `${row.employee_name} (#${row.id})` : `Emergency Request #${row?.id || ''}`,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      VIEW,
      {
        key: LIST_EDIT,
        visibleWhen: (row) => Boolean(row?.can_edit),
      },
      HISTORY,
      {
        key: LIST_DELETE,
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
    ],
    extraPermissions: ['resolve'],
    detailsActions: [
      {
        key: DETAIL_EDIT,
        visibleWhen: (row) => Boolean(row?.can_edit),
      },
      DETAIL_HISTORY,
      {
        key: DETAIL_DELETE,
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
    ],
    detailsExtraPermissions: ['resolve'],
    filterKeys: ['employee', 'pay_period', 'status', 'next_action', 'route'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name, ID, pay period, reason or #record',
    },
  }
);

export default EMERGENCY_ADVANCE_PAYOUT_CONFIG;
