import { FEATURE_KEYS } from '@/core';

export const TAX_MANAGEMENT_CONFIG = {
  featureName: FEATURE_KEYS.TAX_MANAGEMENT,
  queryKey: 'tax-management',
  title: 'Tax Management',
  modelName: 'Tax Management',
  subName: 'Payroll Management',
  icon: 'solar:bill-check-broken',
  basePath: '/payroll/tax-management',
  actions: ['view'],
};

export default TAX_MANAGEMENT_CONFIG;
