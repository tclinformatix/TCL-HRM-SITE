import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;

/**
 * Module Configuration: Termination Policy
 * Central module metadata, API paths, and query key.
 */
export const TERMINATION_POLICY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.TERMINATION_POLICY,
  {
    modelName: 'Termination Policy',
    apiBasePath: '/api/employee/employee/company-termination-policy-settings',
    headerActions: [CREATE, MODEL_HISTORY],
    filterKeys: [],
    search: {
      param: 'search',
      placeholder: 'Search by notice period name...',
    },
  }
);

export default TERMINATION_POLICY_CONFIG;
