import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Benefits (Allowances)
 */
export const EMPLOYEE_BENEFITS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_ALLOWANCES,
  {
    modelName: 'Employee Benefit',
    apiBasePath: '/api/service_payroll/employee-allowances',
    basePath: '/employees/employee-benefits',
    requireCompany: true,
    hasDetailsPage: true,
    defaultPageSize: 20,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    extraPermissions: [
      'bulk_upload',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
    filterKeys: ['allowance_type', 'is_active'],
    defaultCollapsedFilters: true,
    guideId: 'employee-allowances',
    detailGuideId: 'employee-allowances/detail',
    guideFilterAliases: {
      company: 'employee-allowances.filter.company',
      allowance_type: 'employee-allowances.filter.type',
      is_active: 'employee-allowances.filter.status',
    },
    recordLabel: (row) =>
      row?.employee_full_name
        ? `${row.allowance_name || 'Benefit'} (${row.employee_full_name})`
        : row?.allowance_name || `#${row?.id}`,
    search: {
      param: 'search',
      placeholder: 'Search by employee name, ID...',
    },
    emptyText: 'No employee benefits found.',
  }
);

export default EMPLOYEE_BENEFITS_CONFIG;
