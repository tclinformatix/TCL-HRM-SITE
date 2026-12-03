import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, DELETE, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Pay Periods
 */
export const PAY_PERIOD_CONFIG = defineModuleConfig(FEATURE_KEYS.PAY_PERIOD, {
  modelName: 'Pay Period',
  title: 'Pay Periods',
  createLabel: 'Create Pay Period',
  apiBasePath: '/api/service_payroll/pay-periods',
  basePath: '/payroll/pay-period',
  requireCompany: true,
  hasDetailsPage: true,
  defaultPageSize: 20,
  headerActions: [CREATE, MODEL_HISTORY],
  listActions: [VIEW, EDIT, DELETE, HISTORY],
  filterKeys: ['status'],
  defaultCollapsedFilters: false,
  guideId: 'pay-period',
  recordLabel: (row) => row?.period_name || `Pay Period #${row?.id ?? ''}`,
  search: {
    param: 'search',
    placeholder: 'Search by period name...',
  },
  emptyText: 'No pay period records found.',
});

export default PAY_PERIOD_CONFIG;
