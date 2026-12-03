import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { EDIT, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Company Department Type
 * Single source of truth for metadata, API base path, permissions, and guide anchors.
 */
export const COMPANY_DEPARTMENT_TYPE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPANY_DEPARTMENT_TYPE,
  {
    modelName: 'Department Type',
    apiBasePath: '/api/business_company/company-department-type',
    basePath: '/business-company/company-department-type',
    requireCompany: true,
    hasDetailsPage: false,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [EDIT, HISTORY, DELETE],
    filterKeys: [],
    defaultCollapsedFilters: false,
    guideId: 'company-department-type',
    guideFilterAliases: {
      company: 'company-department-type.filter.company',
    },
    recordLabel: (row) => row?.department_type || row?.name || 'Department Type',
    search: {
      param: 'search',
      placeholder: 'Search department type name, description...',
    },
  }
);

export default COMPANY_DEPARTMENT_TYPE_CONFIG;
