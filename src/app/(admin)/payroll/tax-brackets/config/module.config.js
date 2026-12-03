import { FEATURE_KEYS } from '@/core';

export const TAX_BRACKETS_CONFIG = {
  featureName: FEATURE_KEYS.TAX_BRACKETS,
  queryKey: 'tax-brackets',
  title: 'Tax Brackets',
  modelName: 'Tax Bracket',
  subName: 'Payroll Management',
  icon: 'solar:list-broken',
  basePath: '/payroll/tax-brackets',
  apiBasePath: '/api/service_payroll/tax-brackets',
  guideId: 'payroll.taxBrackets',
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  requireCompany: true,
  defaultPageSize: 20,
  createLabel: 'Create Tax Bracket',
  filterKeys: ['gender'],
  actions: ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  listActions: ['view', 'edit', 'history', 'delete'],
  headerActions: ['create', 'history'],
  search: {
    placeholder: 'Search by bracket name or gender...',
  },
  recordLabel: (row) => row?.bracket_name || `#${row?.id ?? ''}`,
};

export default TAX_BRACKETS_CONFIG;
