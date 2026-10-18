import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Employee Resignation Management
 * Automatically inherits featureName, title, subName, basePath, actions,
 * and canonical queryKey from FEATURES_REGISTRY for complete DRY compliance.
 */
export const RESIGNATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_RESIGNATION_MANAGEMENT,
  {
    modelName: 'Resignation Request',
    apiBasePath: '/api/employee/employee/employee-resignation-management',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    filterKeys: ['employee', 'notice_period_type', 'status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default RESIGNATION_CONFIG;
