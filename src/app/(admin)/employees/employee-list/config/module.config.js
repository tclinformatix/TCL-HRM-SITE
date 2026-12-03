import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, DELETE, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Directory (List & Profile)
 */
export const EMPLOYEE_DIRECTORY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE,
  {
    modelName: 'Employee',
    title: 'Employee List',
    createLabel: 'Add Employee',
    apiBasePath: '/api/employee/employee',
    // Individual employee profiles resolve at /employees/[employeeId]
    basePath: '/employees',
    requireCompany: true,
    hasDetailsPage: true,
    defaultPageSize: 20,
    alwaysDrawer: true,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, DELETE, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    extraPermissions: [
      'update',
      'export',
      'excel_export',
      'bulk_upload',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
    ],
    filterKeys: ['location', 'department', 'designation_id', 'status'],
    defaultCollapsedFilters: false,
    guideId: 'employee',
    detailGuideId: 'employee/detail',
    guideFilterAliases: {
      company: 'employee.filter.company',
      location: 'employee.filter.location',
      department: 'employee.filter.department',
      designation_id: 'employee.filter.designation',
      status: 'employee.filter.status',
    },
    recordLabel: (row) =>
      row?.employee_full_name
        ? `${row.employee_full_name} (${row.employee_id || row.id || ''})`
        : row?.employee_id || `#${row?.id ?? ''}`,
    search: {
      param: 'search',
      placeholder: 'Search by employee ID, name, email, phone, or department...',
    },
    emptyText: 'No employees found matching your search.',
  }
);

export default EMPLOYEE_DIRECTORY_CONFIG;
