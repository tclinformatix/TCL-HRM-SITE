import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { EDIT, DELETE, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: Employee Hierarchy
 */
export const EMPLOYEE_HIERARCHY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_HIERARCHY,
  {
    modelName: 'Reporting Line',
    title: 'Employee Hierarchy',
    subName: 'Employees',
    createLabel: 'Add Reporting Line',
    apiBasePath: '/api/employee/employee-hierarchy',
    basePath: '/employees/employee-hierarchy',
    requireCompany: true,
    hasDetailsPage: false,
    defaultPageSize: 20,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      {
        key: 'graph',
        label: 'View Graph',
        icon: 'solar:users-group-rounded-broken',
        variant: 'soft-info',
        permission: 'view',
      },
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        permission: 'view',
      },
      EDIT,
      {
        key: 'deactivate',
        label: 'Deactivate',
        icon: 'solar:pause-circle-broken',
        variant: 'soft-warning',
        permission: 'update',
        visible: (row) => Boolean(row?.is_active),
      },
      DELETE,
      HISTORY,
    ],
    extraPermissions: ['analysis'],
    filterKeys: ['location', 'department', 'designation_id', 'employee'],
    defaultCollapsedFilters: false,
    guideId: 'employee-hierarchy',
    guideFilterAliases: {
      company: 'employee-hierarchy.filter.company',
      location: 'employee-hierarchy.filter.location',
      department: 'employee-hierarchy.filter.department',
      designation_id: 'employee-hierarchy.filter.designation',
      employee: 'employee-hierarchy.filter.employee',
    },
    recordLabel: (row) =>
      row?.employee_full_name
        ? `${row.employee_full_name} → ${row.manager_full_name || 'Top level'}`
        : `#${row?.id ?? ''}`,
    search: {
      param: 'search',
      placeholder: 'Search employee or manager...',
    },
    emptyText: 'No reporting lines match these filters.',
  }
);

export default EMPLOYEE_HIERARCHY_CONFIG;
