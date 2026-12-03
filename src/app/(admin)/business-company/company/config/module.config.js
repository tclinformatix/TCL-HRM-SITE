import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Company Management
 */
export const COMPANY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY,
  {
    modelName: 'Company',
    apiBasePath: '/api/business_company/company',
    basePath: '/business-company/company',
    requireCompany: false,
    hasDetailsPage: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_HISTORY],
    filterKeys: ['company_type', 'status'],
    defaultCollapsedFilters: true,
    guideId: 'company',
    detailGuideId: 'company/detail',
    guideFilterAliases: {
      company_type: 'company.filter.company_type',
      status: 'company.filter.status',
    },
    recordLabel: (row) => row?.name || 'Company',
    search: {
      param: 'search',
      placeholder: 'Search by company name, prefix, registration number...',
    },
  }
);

export default COMPANY_CONFIG;
