import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const REQUISITION_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.REQUISITION_ANALYTICS, {
  title: 'Requisition Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/requisition-analytics',
  lockedTab: 'requisition',
  loadingMessage: 'Loading requisition analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default REQUISITION_ANALYTICS_CONFIG;
