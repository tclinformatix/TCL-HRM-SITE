import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const {
  EDIT: DETAIL_EDIT,
  SUBMIT: DETAIL_SUBMIT,
  CANCEL: DETAIL_CANCEL,
  DELETE: DETAIL_DELETE,
  HISTORY: DETAIL_HISTORY,
} = DETAILS_ACTIONS;

/**
 * Module Configuration: My Working Location Transfer Requests (Self-Service)
 */
export const WORKING_LOCATION_TRANSFER_REQUEST_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_WORKING_LOCATION_TRANSFER_REQUEST,
  {
    modelName: 'Working Location Transfer Request',
    apiBasePath: '/api/employee/employee/employee-working-location-transfer-requests',
    basePath: '/employees/working-location-transfer-requests',
    requireCompany: false,
    hasDetailsPage: true,
    defaultPageSize: 20,
    headerActions: [CREATE],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_SUBMIT, DETAIL_CANCEL, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: ['status'],
    defaultCollapsedFilters: true,
    guideId: 'employee-working-location-transfer-request',
    detailGuideId: 'employee-working-location-transfer-request/detail',
    guideFilterAliases: {
      status: 'employee-working-location-transfer-request.filter.status',
    },
    recordLabel: (row) =>
      row?.transferred_location_details?.name
        ? `Transfer to ${row.transferred_location_details.name}`
        : 'Transfer Request',
    search: {
      param: 'search',
      placeholder: 'Search transfer requests...',
    },
    emptyText: 'No working location transfer requests found.',
  }
);

export default WORKING_LOCATION_TRANSFER_REQUEST_CONFIG;
