import { FEATURE_KEYS } from '@/core';

export const MANUAL_TAX_CONFIG = {
  featureName: FEATURE_KEYS.MANUAL_TAX,
  queryKey: 'manual-tax',
  title: 'Manual Tax',
  modelName: 'Manual Tax',
  subName: 'Payroll Management',
  icon: 'solar:banknote-broken',
  basePath: '/payroll/manual-tax',
  apiBasePath: '/api/service_payroll/manual-tax',
  guideId: 'payroll.manualTax',
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  requireCompany: true,
  defaultPageSize: 20,
  createLabel: 'Add Manual Tax',
  filterKeys: ['location', 'department', 'designation_id', 'employee'],
  actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  listActions: ['view', 'edit', 'history', 'delete'],
  headerActions: ['create', 'history'],
  search: {
    placeholder: 'Search by employee name or ID...',
  },
  recordLabel: (row) => row?.employee_name || row?.employee || `#${row?.id ?? ''}`,
};

export default MANUAL_TAX_CONFIG;
