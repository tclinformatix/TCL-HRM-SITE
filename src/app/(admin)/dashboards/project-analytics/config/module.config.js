import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const PROJECT_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.PROJECT_ANALYTICS, {
  title: 'Project Analytics',
  subName: 'Dashboards',
  basePath: '/dashboards/project-analytics',
  lockedTab: 'projects',
  loadingMessage: 'Loading projects analytics…',
  actions: ['view'],
  listPermissions: ['view'],
});

export default PROJECT_ANALYTICS_CONFIG;
