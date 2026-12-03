import { FEATURE_KEYS } from '@/core';

export const TAX_SUMMARY_CONFIG = {
  featureName: FEATURE_KEYS.TAX_SUMMARY,
  queryKey: 'tax-summary',
  title: 'Tax Summary',
  modelName: 'Tax Summary',
  subName: 'Payroll Management',
  icon: 'solar:pie-chart-broken',
  basePath: '/payroll/tax-summary',
  apiBasePath: '/api/service_payroll/tax',
  guideId: 'payroll.taxSummary',
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  requireCompany: true,
  defaultPageSize: 20,
  filterKeys: ['location', 'payroll_run', 'employee', 'fiscal_start_year', 'fiscal_end_year'],
  actions: ['view', 'export', 'excel_export'],
  headerActions: [],
  search: {
    placeholder: 'Search by run name or pay period...',
  },
};

export default TAX_SUMMARY_CONFIG;
