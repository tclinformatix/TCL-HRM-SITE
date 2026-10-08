import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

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
    isHrm: true,
    filterKeys: ['status'],
    search: {
      param: 'search',
      placeholder: 'Search resignation requests...',
    },
  }
);

export default MY_RESIGNATION_CONFIG;
