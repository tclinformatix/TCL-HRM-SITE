import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY, DELETE } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Company Groups
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const COMPANY_GROUP_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_GROUP,
  {
    modelName: 'Company Group',
    apiBasePath: '/api/business_company/company-group',
    basePath: '/business-company/company-group',
    requireCompany: false,
    hasDetailsPage: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY, DELETE],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: [],
    defaultCollapsedFilters: false,
    search: {
      param: 'search',
      placeholder: 'Search by group name, city, website...',
    },
  }
);

export default COMPANY_GROUP_CONFIG;
