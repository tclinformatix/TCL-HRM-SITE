import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL } = DETAILS_ACTIONS;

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
    requireCompany: false,
    filterKeys: ['status', 'year'],
    headerActions: [CREATE],
    listActions: [VIEW],
    detailsActions: [SUBMIT, CANCEL, EDIT],
    search: {
      param: 'search',
      placeholder: 'Search encashment requests...',
    },
    emptyText: 'No encashment requests found.',
  }
);

export default MY_ENCASHMENT_REQUESTS_CONFIG;
