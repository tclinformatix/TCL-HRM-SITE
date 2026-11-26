import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Leave Balance
 * Master descriptor governing endpoints, permissions, actions, and filter bars.
 */
export const LEAVE_BALANCE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LEAVE_BALANCE,
  {
    modelName: 'Leave Balance',
    recordLabel: (row) =>
      row?.employee?.employee_full_name
        ? `${row.employee.employee_full_name} (${row?.leave_policy?.leave_type || 'Leave Balance'} - ${row?.year})`
        : `#${row?.id}`,
    apiBasePath: '/api/service_leave_management/employee-leave-balances',
    hasDetailsPage: true,
    guideId: 'leave-balance',
    guideFilterAliases: { leave_policy: 'policy' },
    filterKeys: ['year', 'leave_policy', 'employee'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    extraPermissions: ['update'],
    detailsActions: [EDIT, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by employee id, date, year...',
    },
    emptyText: 'No leave balances found.',
  }
);

export default LEAVE_BALANCE_CONFIG;
