import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Resignation Policy
 * Central module metadata, API paths, and query key.
 */
export const RESIGNATION_POLICY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RESIGNATION_POLICY,
  {
    modelName: 'Resignation Policy',
    apiBasePath: '/api/employee/employee/company-resignation-policy-settings',
    isHrm: false,
    filterKeys: [],
    search: {
      param: 'search',
      placeholder: 'Search by notice period name...',
    },
  }
);

export default RESIGNATION_POLICY_CONFIG;
