import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { APPROVE, REJECT, MARK_AS_PAID, EDIT, DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Bonus Records
 * Archetype A: Full Lifecycle & Workflow Module.
 * Automatically inherits title, category, basePath, permissions, and queryKey
 * from central FEATURES_REGISTRY.
 */
export const BONUS_RECORD_CONFIG = defineModuleConfig(FEATURE_KEYS.BONUS_RECORD, {
  modelName: 'Bonus Record',
  recordLabel: (row) => row?.employee_details?.employee_full_name || row?.employee_full_name || 'Bonus Record',
  apiBasePath: '/api/service_payroll/bonus-records',
  hasDetailsPage: true,
  bulkUpload: true,
  headerActions: [CREATE, MODEL_HISTORY],
  listActions: [VIEW, HISTORY],
  extraPermissions: ['approve', 'reject'],
  detailsActions: [APPROVE, REJECT, MARK_AS_PAID, EDIT, DELETE, DETAIL_HISTORY],
  filterKeys: ['employee', 'bonus_type', 'pay_period', 'status', 'bonus_date_from', 'bonus_date_to'],
  defaultCollapsedFilters: true,
  emptyText: 'No bonus records found.',
  search: {
    param: 'search',
    placeholder: 'Search by employee name or ID...',
  },
  guideId: 'bonus-records',
});

export default BONUS_RECORD_CONFIG;
