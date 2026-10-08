import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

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
    isHrm: true,
    filterKeys: ['employee', 'termination_type', 'termination_reason', 'notice_period_type', 'status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
  }
);

export default TERMINATION_CONFIG;
