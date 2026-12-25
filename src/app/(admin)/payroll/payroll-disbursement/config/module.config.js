import { defineModuleConfig, FEATURE_KEYS } from '@/core';

export const PAYROLL_DISBURSEMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_DISBURSEMENT, {
  queryKey: 'payroll-disbursement',
  title: 'Payroll Disbursement',
  modelName: 'Payroll Disbursement',
  subName: 'Payroll',
  icon: 'solar:card-send-broken',
  basePath: '/payroll/payroll-disbursement',
  apiBasePath: '/api/service_payroll/payroll/disbursement',
  guideId: 'payroll.disbursement',
  hasDetailsPage: true,
  isNavigation: true,
  bulkUpload: false,
  requireCompany: true,
  defaultPageSize: 10,
  filterKeys: ['location', 'pay_period'],
  actions: ['view', 'mark-as-pay', 'hold', 'release-hold'],
  listPermissions: ['view', 'mark-as-pay', 'hold', 'release-hold'],
  listActions: ['view'],
  headerActions: [],
  defaultCollapsedFilters: false,
  search: {
    placeholder: 'Search by run or pay period...',
  },
  recordLabel: (row) => row?.run_name || `#${row?.id ?? ''}`,
});

export default PAYROLL_DISBURSEMENT_CONFIG;
