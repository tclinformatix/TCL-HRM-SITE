import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const FINANCE_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.FINANCE_ANALYTICS, {
  title: 'Finance & Accounting',
  subName: 'Dashboards',
  basePath: '/dashboards/finance-analytics',
  lockedTab: 'finance',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading the ledger analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default FINANCE_ANALYTICS_CONFIG;
