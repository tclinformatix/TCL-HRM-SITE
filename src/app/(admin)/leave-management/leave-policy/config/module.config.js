import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY, DELETE: LIST_DELETE } = LIST_ACTIONS;
const { EDIT, DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Leave Policy
 * Master descriptor governing endpoints, permissions, actions, and filter bars.
 */
export const LEAVE_POLICY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.LEAVE_POLICY,
  {
    modelName: 'Leave Policy',
    recordLabel: (row) => row?.leave_type || `#${row?.id}`,
    apiBasePath: '/api/service_leave_management/leave-policies',
    hasDetailsPage: true,
    guideId: 'leave-policy',
    guideFilterAliases: { is_active: 'status' },
    filterKeys: ['is_active'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY, LIST_DELETE],
    detailsActions: [EDIT, DELETE, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by leave type...',
    },
    emptyText: 'No leave policies found.',
  }
);

export default LEAVE_POLICY_CONFIG;
