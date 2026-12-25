import { defineModuleConfig, FEATURE_KEYS } from '@/core'

export const ANALYTICS_WORKSPACE_CONFIG = defineModuleConfig(FEATURE_KEYS.ANALYTICS, {
  title: 'Employee Workspace',
  subName: 'Dashboards',
  basePath: '/dashboards/analytics',
  lockedTab: 'workspace',
  approvalsPlacement: 'tab',
  loadingMessage: 'Loading your workspace…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default ANALYTICS_WORKSPACE_CONFIG;
