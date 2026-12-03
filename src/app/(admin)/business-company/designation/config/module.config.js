import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Company Designations
 */
export const COMPANY_DESIGNATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.DESIGNATION,
  {
    modelName: 'Company Designation',
    apiBasePath: '/api/business_company/company-designation',
    basePath: '/business-company/designation',
    requireCompany: true,
    hasDetailsPage: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    extraPermissions: ['assign', 'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'],
    detailsExtraPermissions: ['assign'],
    filterKeys: ['department', 'is_management', 'is_executive'],
    defaultCollapsedFilters: true,
    guideId: 'designation',
    detailGuideId: 'designation/detail',
    guideFilterAliases: {
      company: 'designation.filter.company',
      department: 'designation.filter.department',
      is_management: 'designation.filter.is_management',
      is_executive: 'designation.filter.is_executive',
    },
    recordLabel: (row) => row?.title || 'Company Designation',
    search: {
      param: 'search',
      placeholder: 'Search by designation title, code, description...',
    },
  }
);

export default COMPANY_DESIGNATION_CONFIG;
