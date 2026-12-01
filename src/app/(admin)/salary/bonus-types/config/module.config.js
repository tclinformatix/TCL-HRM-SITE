import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Bonus Types
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const BONUS_TYPES_CONFIG = defineModuleConfig(
  FEATURE_KEYS.BONUS_TYPE,
  {
    modelName: 'Bonus Type',
    apiBasePath: '/api/service_payroll/bonus-types',
    hasDetailsPage: false,
    recordLabel: 'bonus_name',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, EDIT, HISTORY, DELETE],
    filterKeys: ['calculation_type', 'is_taxable', 'is_recurring', 'is_active'],
    defaultCollapsedFilters: true,
    search: {
      param: 'search',
      placeholder: 'Search by bonus name or code...',
    },
    emptyText: 'No bonus types found.',
    guideId: 'bonus-types',
  }
);

export default BONUS_TYPES_CONFIG;
