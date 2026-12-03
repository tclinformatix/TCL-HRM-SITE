import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Company Locations
 */
export const COMPANY_LOCATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_LOCATION,
  {
    modelName: 'Company Location',
    apiBasePath: '/api/business_company/company-location',
    basePath: '/business-company/company-location',
    requireCompany: true,
    hasDetailsPage: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: ['location_type'],
    defaultCollapsedFilters: true,
    guideId: 'company-location',
    detailGuideId: 'company-location/detail',
    guideFilterAliases: {
      company: 'company-location.filter.company',
      location_type: 'company-location.filter.location_type',
    },
    recordLabel: (row) => row?.name || 'Company Location',
    search: {
      param: 'search',
      placeholder: 'Search by location name, code, city, address...',
    },
  }
);

export default COMPANY_LOCATION_CONFIG;
