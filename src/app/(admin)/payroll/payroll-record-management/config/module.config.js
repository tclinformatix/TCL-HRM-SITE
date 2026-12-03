import { FEATURE_KEYS } from '@/core';

export const PAYROLL_RECORD_MANAGEMENT_CONFIG = {
  featureName: FEATURE_KEYS.PAYROLL_RECORD_MANAGEMENT,
  queryKey: 'payroll-record-management',
  title: 'Payroll Record Management',
  modelName: 'Payroll Record',
  subName: 'Payroll Management',
  icon: 'solar:document-text-broken',
  basePath: '/payroll/payroll-record-management',
  apiBasePath: '/api/service_payroll/payroll-records',
  guideId: 'payroll.recordManagement',
  actions: ['view', 'update', 'export', 'analysis'],
};

export default PAYROLL_RECORD_MANAGEMENT_CONFIG;
