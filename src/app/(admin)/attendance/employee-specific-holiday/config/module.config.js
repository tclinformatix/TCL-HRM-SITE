import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Specific Holiday (Tab inside Holiday Management Hub)
 */
export const EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_SPECIFIC_HOLIDAY,
  {
    modelName: 'Employee Specific Holiday',
    title: 'Employee Specific Holiday',
    recordLabel: (row) =>
      row?.employee_details?.employee_name ||
      (row?.id ? `#${row.id}` : 'Employee Specific Holiday'),
    apiBasePath: '/api/service_attendance/employee-specific-holiday',
    guideId: 'holiday.employee',
    guideFilterAliases: {
      company: 'holiday.employee.filter.company',
    },
    filterKeys: ['location', 'department', 'designation_id', 'employee'],
    alwaysDrawer: true,
    defaultPageSize: 20,
    hasDetailsPage: false,
    isNavigation: false,
    createLabel: 'Add Holiday',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      { key: VIEW, isNavigation: false },
      EDIT,
      DELETE,
      LIST_HISTORY,
    ],
    detailsActions: [DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
    emptyText: 'No employee specific holidays found.',
  }
);

export default EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG;
