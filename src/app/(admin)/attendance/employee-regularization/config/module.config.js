import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Regularization (Archetype A)
 * Approver & HR portal for reviewing and adjusting employee attendance regularization requests.
 */
export const EMPLOYEE_REGULARIZATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ATTENDANCE_REGULARIZATION,
  {
    modelName: 'Employee Regularization',
    title: 'Employee Regularization Requests',
    recordLabel: (row) =>
      row?.regularization_details?.date || (row?.id ? `#${row.id}` : 'Employee Regularization'),
    apiBasePath: '/api/service_attendance/employee-regularization',
    guideId: 'attendance-regularization',
    guideFilterAliases: {
      company: 'attendance-regularization.filter.company',
      requested_status: 'attendance-regularization.filter.requested-status',
      status: 'attendance-regularization.filter.status',
      start_date: 'attendance-regularization.filter.start_date',
      end_date: 'attendance-regularization.filter.end_date',
    },
    filterKeys: ['requested_status', 'status', 'start_date', 'end_date'],
    defaultPageSize: 10,
    hasDetailsPage: true,
    headerActions: [MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by employee id, name',
    },
    emptyText: 'No regularization requests found.',
  }
);

export default EMPLOYEE_REGULARIZATION_CONFIG;
