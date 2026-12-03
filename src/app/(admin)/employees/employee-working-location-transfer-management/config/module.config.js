import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const {
  EDIT: DETAIL_EDIT,
  SUBMIT: DETAIL_SUBMIT,
  CANCEL: DETAIL_CANCEL,
  DELETE: DETAIL_DELETE,
  HISTORY: DETAIL_HISTORY,
} = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Working Location Transfer Management
 */
export const WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_MANAGEMENT,
  {
    modelName: 'Working Location Transfer',
    apiBasePath: '/api/employee/employee/employee-working-location-transfer-management',
    basePath: '/employees/employee-working-location-transfer-management',
    requireCompany: true,
    hasDetailsPage: true,
    defaultPageSize: 20,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_SUBMIT, DETAIL_CANCEL, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: ['employee', 'current_location', 'transferred_location', 'status'],
    defaultCollapsedFilters: true,
    guideId: 'employee-working-location-transfer-management',
    detailGuideId: 'employee-working-location-transfer-management/detail',
    guideFilterAliases: {
      company: 'employee-working-location-transfer-management.filter.company',
      employee: 'employee-working-location-transfer-management.filter.employee',
      current_location: 'employee-working-location-transfer-management.filter.current_location',
      transferred_location: 'employee-working-location-transfer-management.filter.transferred_location',
      status: 'employee-working-location-transfer-management.filter.status',
    },
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (${row.employee_details.employee_id})`
        : 'Transfer Record',
    search: {
      param: 'search',
      placeholder: 'Search by employee ID, employee name...',
    },
    emptyText: 'No location transfer records found.',
  }
);

export default WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG;
