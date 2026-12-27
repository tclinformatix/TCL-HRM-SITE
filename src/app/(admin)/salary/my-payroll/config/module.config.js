import { FEATURE_KEYS, defineModuleConfig } from '@/core';

/** My Payroll: the logged-in employee's own approved and paid payroll. Read-only. */
export const MY_PAYROLL_CONFIG = defineModuleConfig(FEATURE_KEYS.MY_PAYROLL, {
  modelName: 'Payslip',
  subName: 'Salary',
  apiBasePath: '/api/service_payroll/payroll-records/mine',
  guideId: 'my-payroll',
  actions: ['view', 'export'],
  listPermissions: ['view', 'export'],
});

export default MY_PAYROLL_CONFIG;
