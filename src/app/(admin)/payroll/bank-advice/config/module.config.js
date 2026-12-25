import { FEATURE_KEYS } from '@/core';

export const BANK_ADVICE_CONFIG = {
  featureName: FEATURE_KEYS.BANK_ADVICE,
  queryKey: 'bank-advice',
  title: 'Bank Advice',
  modelName: 'Bank Advice',
  subName: 'Payroll Management',
  icon: 'solar:letter-broken',
  basePath: '/payroll/bank-advice',
  apiBasePath: '/api/service_payroll/payroll/bank-advice',
  guideId: 'payroll.bankAdvice',
  hasDetailsPage: true,
  isNavigation: true,
  bulkUpload: false,
  requireCompany: true,
  defaultPageSize: 20,
  filterKeys: ['advice_status', 'from_date', 'to_date'],
  actions: ['view', 'create', 'update', 'delete', 'export'],
  listActions: ['view', 'export'],
  headerActions: [],
  defaultCollapsedFilters: false,
  search: {
    placeholder: 'Search by reference number...',
  },
  recordLabel: (row) => row?.reference_no || `#${row?.id ?? ''}`,
};

export default BANK_ADVICE_CONFIG;
