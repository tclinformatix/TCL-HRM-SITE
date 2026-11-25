import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Encashment Requests
 * Self-service portal for employees to request leave encashment and track request status.
 */
export const MY_ENCASHMENT_REQUESTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MY_ENCASHMENT_REQUESTS,
  {
    modelName: 'Encashment Request',
    recordLabel: 'id',
    apiBasePath: '/api/service_leave_management/leave-encashment-requests',
    guideId: 'employee-encashment',
    filterKeys: ['status', 'year'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [SUBMIT, CANCEL, EDIT, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search encashment requests...',
    },
    emptyText: 'No encashment requests found.',
  }
);

export default MY_ENCASHMENT_REQUESTS_CONFIG;
