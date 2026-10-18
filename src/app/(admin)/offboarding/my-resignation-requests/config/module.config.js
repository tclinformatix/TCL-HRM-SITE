import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: My Resignation Requests
 * Automatically inherits featureName, title, subName, basePath, actions,
 * and canonical queryKey from FEATURES_REGISTRY for complete DRY compliance.
 */
export const MY_RESIGNATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST,
  {
    modelName: 'Resignation Request',
    apiBasePath: '/api/employee/employee/employee-resignation-requests',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    filterKeys: ['status'],
    search: {
      param: 'search',
      placeholder: 'Search resignation requests...',
    },
  }
);

export default MY_RESIGNATION_CONFIG;
