import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;

/**
 * Module Configuration: Resignation Policy
 * Central module metadata, API paths, and query key.
 */
export const RESIGNATION_POLICY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RESIGNATION_POLICY,
  {
    modelName: 'Resignation Policy',
    apiBasePath: '/api/employee/employee/company-resignation-policy-settings',
    headerActions: [CREATE, MODEL_HISTORY],
    filterKeys: [],
    search: {
      param: 'search',
      placeholder: 'Search by notice period name...',
    },
  }
);

export default RESIGNATION_POLICY_CONFIG;
