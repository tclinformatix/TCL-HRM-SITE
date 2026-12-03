import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const INVENTORY_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.INVENTORY_ANALYTICS, {
  title: 'Inventory Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/inventory-analytics',
  lockedTab: 'inventory',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading inventory analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default INVENTORY_ANALYTICS_CONFIG;
