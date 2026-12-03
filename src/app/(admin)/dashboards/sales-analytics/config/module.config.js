import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const SALES_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.SALES_ANALYTICS, {
  title: 'Sales Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/sales-analytics',
  lockedTab: 'sales',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading sales analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default SALES_ANALYTICS_CONFIG;
