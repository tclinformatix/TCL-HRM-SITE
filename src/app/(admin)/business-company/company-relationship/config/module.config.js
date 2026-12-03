import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Company Relationships
 */
export const COMPANY_RELATIONSHIP_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_RELATIONSHIP,
  {
    modelName: 'Company Relationship',
    apiBasePath: '/api/business_company/company-relationship',
    basePath: '/business-company/company-relationship',
    requireCompany: true,
    hasDetailsPage: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, EDIT, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: ['relationship_type', 'is_active'],
    defaultCollapsedFilters: true,
    guideId: 'company-relationship',
    detailGuideId: 'company-relationship/detail',
    guideFilterAliases: {
      company: 'company-relationship.filter.company',
      relationship_type: 'company-relationship.filter.relationship_type',
      is_active: 'company-relationship.filter.status',
    },
    recordLabel: (row) =>
      `${row?.from_company_name || 'Company'} → ${row?.to_company_name || 'Company'}`,
    search: {
      param: 'search',
      placeholder: 'Search by company name, relationship type, or terms...',
    },
  }
);

export default COMPANY_RELATIONSHIP_CONFIG;
