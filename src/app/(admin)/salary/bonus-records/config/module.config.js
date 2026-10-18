import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Bonus Records
 * Archetype A: Full Lifecycle & Workflow Module.
 * Automatically inherits title, category, basePath, permissions, and queryKey
 * from central FEATURES_REGISTRY.
 */
export const BONUS_RECORD_CONFIG = defineModuleConfig(FEATURE_KEYS.BONUS_RECORD, {
  modelName: 'Bonus Record',
  apiBasePath: '/api/service_payroll/bonus-records',
  hasDetailsPage: true,
  headerActions: [CREATE, MODEL_HISTORY],
  listActions: [VIEW, HISTORY],
  filterKeys: ['employee', 'bonus_type', 'pay_period', 'status'],
  extraFilterKeys: ['bonus_date_from', 'bonus_date_to'],
  defaultCollapsedFilters: true,
  search: {
    param: 'search',
    placeholder: 'Search by employee name or ID...',
  },
});

export default BONUS_RECORD_CONFIG;
