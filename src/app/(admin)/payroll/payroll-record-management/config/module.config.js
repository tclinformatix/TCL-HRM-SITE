import { defineModuleConfig, FEATURE_KEYS } from '@/core';

export const PAYROLL_RECORD_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PAYROLL_RECORD_MANAGEMENT,
  {
    queryKey: 'payroll-record-management',
    title: 'Payroll Record Management',
    modelName: 'Payroll Record',
    subName: 'Payroll Management',
    icon: 'solar:document-text-broken',
    basePath: '/payroll/payroll-record-management',
    apiBasePath: '/api/service_payroll/payroll-records',
    guideId: 'payroll.recordManagement',
    hasDetailsPage: false,
    isNavigation: false,
    bulkUpload: false,
    requireCompany: true,
    defaultPageSize: 15,
    filterKeys: ['location'],
    actions: ['view', 'update', 'export', 'analysis'],
    listPermissions: ['view', 'update', 'export', 'analysis'],
    listActions: ['view'],
    headerActions: [],
    defaultCollapsedFilters: false,
    search: {
      placeholder: 'Search payroll runs...',
    },
    recordLabel: (row) => row?.run_name || `#${row?.id ?? ''}`,
  }
);

export default PAYROLL_RECORD_MANAGEMENT_CONFIG;
