import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const PAYROLL_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_ANALYTICS, {
  title: 'Payroll Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/payroll-analytics',
  lockedTab: 'payroll',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading payroll runs and periods analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default PAYROLL_ANALYTICS_CONFIG;
