import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const PRODUCTION_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.PRODUCTION_ANALYTICS, {
  title: 'Production Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/production-analytics',
  lockedTab: 'production',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading production analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default PRODUCTION_ANALYTICS_CONFIG;
