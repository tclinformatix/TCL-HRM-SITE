import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const HR_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.HR_ANALYTICS, {
  title: 'HR Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/hr-analytics',
  lockedTab: 'hr',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading the workforce analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default HR_ANALYTICS_CONFIG;
