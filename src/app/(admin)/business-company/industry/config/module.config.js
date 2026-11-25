import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Industry Management
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const INDUSTRY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.INDUSTRY,
  {
    modelName: 'Industry',
    apiBasePath: '/api/business_company/industry',
    requireCompany: false,
    hasDetailsPage: false,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, EDIT, HISTORY, DELETE],
    guideId: 'industry',
    guideFilterAliases: { industry_type: 'industry.filter.industry_type' },
    filterKeys: ['industry_type'],
    defaultCollapsedFilters: true,
    search: {
      param: 'search',
      placeholder: 'Search by industry name, description...',
    },
  }
);

export default INDUSTRY_CONFIG;
