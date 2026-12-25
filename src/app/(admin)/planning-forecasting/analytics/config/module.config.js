import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.PF_REPORTS, {
  title: 'Dashboards & Reports',
  subName: 'Planning & Forecasting',
  modelName: 'Dashboards & Reports',
  basePath: '/planning-forecasting/analytics',
  companyParamKey: 'company_id',
  hasDetailsPage: false,
  listPermissions: [PERMISSIONS.VIEW],
  guideId: FEATURE_KEYS.PF_REPORTS,
});

export default ANALYTICS_CONFIG;
