import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Salary Advance Settings
 * Single source of truth for module metadata, API routes, and query keys.
 */
export const SALARY_ADVANCE_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_ADVANCE_SETTINGS,
  {
    modelName: 'Salary Advance Settings',
    apiBasePath: '/api/service_payroll/salary-advances/settings',
    actions: ['view', 'create', 'update', 'delete'],
    guideId: 'salary-advance-settings',
  }
);

export default SALARY_ADVANCE_SETTINGS_CONFIG;
