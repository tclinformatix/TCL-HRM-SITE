import { defineModuleConfig, FEATURE_KEYS } from '@/core';

export const PAYROLL_RUN_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PAYROLL_RUN_MANAGEMENT,
  {
    queryKey: 'payroll-run-management',
    title: 'Payroll Run Management',
    modelName: 'Payroll Run',
    subName: 'Payroll',
    icon: 'solar:bill-list-broken',
    basePath: '/payroll/payroll-run-management',
    apiBasePath: '/api/service_payroll/payroll-runs',
    guideId: 'payroll.runManagement',
    hasDetailsPage: true,
    isNavigation: true,
    bulkUpload: false,
    requireCompany: true,
    defaultPageSize: 10,
    createLabel: 'Create Payroll Run',
    filterKeys: ['location', 'pay_period', 'status', 'start_date', 'end_date'],
    listPermissions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'approve',
      'reject',
      'export',
      'excel_export',
      'simulate',
    ],
    actions: [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'approve',
      'reject',
      'export',
      'excel_export',
      'export-system-generated',
      'mark-as-pay',
      'simulate',
      'edit-monthly-salary',
      'bulk-upload',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
    headerActions: ['create', 'history'],
    defaultCollapsedFilters: false,
    search: {
      placeholder: 'Search by run name or pay period...',
    },
    recordLabel: (row) =>
      row?.run_name ? `${row.run_name} (${row.pay_period_name || ''})`.trim() : `#${row?.id ?? ''}`,
  }
);

export default PAYROLL_RUN_MANAGEMENT_CONFIG;
