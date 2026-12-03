import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const TAX_MANAGEMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.TAX_MANAGEMENT, {
  modelName: 'Tax Management',
  title: 'Tax Management',
  subName: 'Payroll Management',
  basePath: '/payroll/tax-management',
  actions: ['view'],
  listPermissions: ['view'],
});

export default TAX_MANAGEMENT_CONFIG;
