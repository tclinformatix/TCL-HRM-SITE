import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Employee Termination Management
 * Automatically inherits featureName, title, subName, basePath, actions,
 * and canonical queryKey from FEATURES_REGISTRY for complete DRY compliance.
 */
export const TERMINATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_TERMINATION_MANAGEMENT,
  {
    modelName: 'Termination Record',
    apiBasePath: '/api/employee/employee/employee-termination-management',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    filterKeys: ['employee', 'termination_type', 'termination_reason', 'termination_policy', 'status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default TERMINATION_CONFIG;
