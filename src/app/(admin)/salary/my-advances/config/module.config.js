import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: My Advances
 * Employee self-service portal for salary advance requests, portfolio tracking, and recovery schedules.
 */
export const MY_ADVANCES_CONFIG = defineModuleConfig(FEATURE_KEYS.MY_ADVANCES, {
  modelName: 'Salary Advance',
  apiBasePath: '/api/service_payroll/salary-advances/employee',
  filterKeys: ['status'],
  search: {
    param: 'search',
    placeholder: 'Search your advance requests...',
  },
});

export default MY_ADVANCES_CONFIG;
