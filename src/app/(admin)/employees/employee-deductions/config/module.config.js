import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Deductions
 */
export const EMPLOYEE_DEDUCTIONS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_DEDUCTIONS,
  {
    modelName: 'Employee Deduction',
    apiBasePath: '/api/service_payroll/employee-deductions',
    basePath: '/employees/employee-deductions',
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
    filterKeys: ['deduction_type', 'is_active'],
    defaultCollapsedFilters: true,
    guideId: 'employee-deductions',
    detailGuideId: 'employee-deductions/detail',
    guideFilterAliases: {
      company: 'employee-deductions.filter.company',
      deduction_type: 'employee-deductions.filter.type',
      is_active: 'employee-deductions.filter.status',
    },
    recordLabel: (row) =>
      row?.employee_full_name
        ? `${row.deduction_name || 'Deduction'} (${row.employee_full_name})`
        : row?.deduction_name || `#${row?.id}`,
    search: {
      param: 'search',
      placeholder: 'Search by employee ID, name...',
    },
    emptyText: 'No employee deductions found.',
  }
);

export default EMPLOYEE_DEDUCTIONS_CONFIG;
