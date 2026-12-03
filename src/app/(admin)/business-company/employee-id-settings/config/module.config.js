import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee ID Settings
 */
export const EMPLOYEE_ID_SETTINGS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_ID_SETTINGS,
  {
    modelName: 'Employee ID Settings',
    apiBasePath: '/api/business_company/company-employee-id-settings',
    basePath: '/business-company/employee-id-settings',
    requireCompany: true,
    hasDetailsPage: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    extraPermissions: ['preview', 'generate', 'analysis'],
    detailsExtraPermissions: ['preview', 'generate', 'analysis'],
    filterKeys: ['id_format', 'is_active'],
    defaultCollapsedFilters: true,
    guideId: 'employee-id-settings',
    detailGuideId: 'employee-id-settings/detail',
    guideFilterAliases: {
      company: 'employee-id-settings.filter.company',
      id_format: 'employee-id-settings.filter.id_format',
      is_active: 'employee-id-settings.filter.status',
    },
    recordLabel: (row) => row?.company_name || 'Employee ID Settings',
    search: {
      param: 'search',
      placeholder: 'Search by company name, format template, prefix, separator...',
    },
  }
);

export default EMPLOYEE_ID_SETTINGS_CONFIG;
