import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, CANCEL, EXPORT, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Leave Requests
 * Self-service portal for employees to apply for and track leave requests.
 */
export const MY_LEAVE_REQUESTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MY_LEAVE_REQUESTS,
  {
    modelName: 'Leave Request',
    recordLabel: 'id',
    apiBasePath: '/api/service_leave_management/employee-leave-request',
    guideId: 'my-leave-requests',
    guideFilterAliases: { leave_policy: 'policy' },
    filterKeys: ['leave_policy', 'status', 'start_date', 'end_date'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, CANCEL, EXPORT, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search leave requests...',
    },
    emptyText: 'No leave requests found.',
  }
);

export default MY_LEAVE_REQUESTS_CONFIG;
