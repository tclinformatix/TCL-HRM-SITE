import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

export const PAYROLL_APPROVAL_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_APPROVAL, {
  modelName: 'Payroll Approval',
  title: 'Payroll Approvals',
  subName: 'Payroll',
  apiBasePath: '/api/service_payroll/payroll-approval',
  hasDetailsPage: false,
  actions: ['view', 'approve', 'reject'],
  search: {
    param: 'search',
    placeholder: 'Search by payroll run, company, or period...',
  },
});

export default PAYROLL_APPROVAL_CONFIG;
