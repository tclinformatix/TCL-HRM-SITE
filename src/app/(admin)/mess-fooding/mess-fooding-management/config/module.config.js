import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, DELETE, SUBMIT, FINALIZE, EXPORT, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Mess Fooding Management
 * Master descriptor governing permissions, endpoints, actions, and filter bar.
 */
export const MESS_FOODING_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MESS_FOODING_MANAGEMENT,
  {
    modelName: 'Mess Fooding Management',
    recordLabel: (row) =>
      `${row?.mess_fooding_name || row?.location_name || 'Location'} — ${row?.pay_period_name || 'Period'}`,
    apiBasePath: '/api/mess-fooding/mess-fooding-header',
    hasDetailsPage: true,
    isNavigation: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    listPermissions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'submit',
      'finalize',
      'export',
    ],
    detailsActions: [EDIT, SUBMIT, FINALIZE, EXPORT, DELETE, DETAIL_HISTORY],
    filterKeys: ['mess_fooding', 'pay_period', 'status'],
    search: {
      param: 'search',
      placeholder: 'Search by location, period, or company...',
    },
    emptyText: 'No mess fooding management records found.',
  }
);

export default MESS_FOODING_MANAGEMENT_CONFIG;
