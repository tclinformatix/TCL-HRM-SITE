import { defineModuleConfig, FEATURE_KEYS } from '@/core';

export const PAYROLL_APPROVAL_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_APPROVAL, {
  queryKey: 'payroll-approval',
  modelName: 'Payroll Approval',
  title: 'Payroll Approvals',
  subName: 'Payroll',
  apiBasePath: '/api/service_payroll/payroll-approval',
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  requireCompany: false,
  defaultPageSize: 10,
  defaultCollapsedFilters: false,
  headerActions: [],
  listActions: ['view'],
  actions: ['view', 'approve', 'reject'],
  listPermissions: ['view', 'approve', 'reject'],
  search: {
    param: 'search',
    placeholder: 'Search by payroll run, company, or period...',
  },
});

export default PAYROLL_APPROVAL_CONFIG;
