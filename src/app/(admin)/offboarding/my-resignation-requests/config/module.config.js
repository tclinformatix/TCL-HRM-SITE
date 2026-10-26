import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Resignation Requests
 * Automatically inherits featureName, title, subName, basePath, actions,
 * and canonical queryKey from FEATURES_REGISTRY for complete DRY compliance.
 */
export const MY_RESIGNATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST,
  {
    modelName: 'Resignation Request',
    recordLabel: (row) => row?.resignation_reason_display,
    apiBasePath: '/api/employee/employee/employee-resignation-requests',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, SUBMIT, CANCEL, DETAIL_HISTORY],
    filterKeys: ['status'],
    search: {
      param: 'search',
      placeholder: 'Search resignation requests...',
    },
    emptyText: 'No resignation requests found.',
  }
);

export default MY_RESIGNATION_CONFIG;
