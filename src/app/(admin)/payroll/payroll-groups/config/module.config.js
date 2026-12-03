import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { EDIT, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Payroll Groups
 */
export const PAYROLL_GROUP_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_GROUP, {
  modelName: 'Payroll Group',
  title: 'Payroll Groups',
  createLabel: 'Create Group',
  apiBasePath: '/api/service_payroll/payroll-groups',
  basePath: '/payroll/payroll-groups',
  requireCompany: true,
  hasDetailsPage: false,
  defaultPageSize: 20,
  headerActions: [CREATE, MODEL_HISTORY],
  listActions: [EDIT, HISTORY, DELETE],
  filterKeys: ['is_active'],
  defaultCollapsedFilters: false,
  guideId: 'payroll-group',
  recordLabel: (row) => row?.name || `Payroll Group #${row?.id ?? ''}`,
  search: {
    param: 'search',
    placeholder: 'Search by group name or employee ID...',
  },
  emptyText: 'No payroll groups yet. Create one to filter payroll screens by it.',
});

export default PAYROLL_GROUP_CONFIG;
