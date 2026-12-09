import { FEATURE_KEYS, PERMISSIONS, defineModuleConfig } from '@/core';

export const COCKPIT_CONFIG = defineModuleConfig(FEATURE_KEYS.PF_DASHBOARD, {
  title: 'Portfolio Cockpit',
  subName: 'Planning & Forecasting',
  modelName: 'Portfolio Cockpit',
  basePath: '/planning-forecasting/cockpit',
  companyParamKey: 'company_id',
  hasDetailsPage: false,
  isHrm: false,
  listPermissions: [PERMISSIONS.VIEW],
  guideId: 'planning-cockpit',
});

export default COCKPIT_CONFIG;
