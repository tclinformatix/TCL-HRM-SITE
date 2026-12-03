import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const PROCUREMENT_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.PROCUREMENT_ANALYTICS, {
  title: 'Procurement Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/procurement-analytics',
  lockedTab: 'procurement',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading procurement analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default PROCUREMENT_ANALYTICS_CONFIG;
