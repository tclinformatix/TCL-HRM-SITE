import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Company Departments
 */
export const COMPANY_DEPARTMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_DEPARTMENT,
  {
    modelName: 'Company Department',
    apiBasePath: '/api/business_company/company-department',
    basePath: '/business-company/company-department',
    requireCompany: true,
    hasDetailsPage: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    extraPermissions: ['assign', 'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'],
    detailsExtraPermissions: ['assign'],
    filterKeys: ['location', 'department_type'],
    defaultCollapsedFilters: true,
    guideId: 'company-department',
    detailGuideId: 'company-department/detail',
    guideFilterAliases: {
      company: 'company-department.filter.company',
      location: 'company-department.filter.location',
      department_type: 'company-department.filter.department_type',
    },
    recordLabel: (row) => row?.name || 'Company Department',
    search: {
      param: 'search',
      placeholder: 'Search by department name, code, location, prefix, type...',
    },
  }
);

export default COMPANY_DEPARTMENT_CONFIG;
