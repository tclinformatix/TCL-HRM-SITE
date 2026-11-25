import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, DELETE: LIST_DELETE, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { SUBMIT, EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Regularization Request (Archetype A)
 * Self-service portal for employees to request attendance corrections.
 */
export const MY_REGULARIZATION_REQUEST_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ATTENDANCE_REGULARIZATION_REQUEST,
  {
    modelName: 'Regularization Request',
    title: 'My Regularization Request',
    recordLabel: (row) =>
      row?.regularization_details?.date || (row?.id ? `#${row.id}` : 'Regularization Request'),
    apiBasePath: '/api/service_attendance/my-regularization-request',
    guideId: 'attendance-regularization-request',
    guideFilterAliases: {
      company: 'attendance-regularization-request.filter.company',
      requested_status: 'attendance-regularization-request.filter.requested-status',
      status: 'attendance-regularization-request.filter.status',
      start_date: 'attendance-regularization-request.filter.start_date',
      end_date: 'attendance-regularization-request.filter.end_date',
    },
    filterKeys: ['requested_status', 'status', 'start_date', 'end_date'],
    defaultPageSize: 10,
    hasDetailsPage: true,
    createLabel: 'New Request',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [
      VIEW,
      { key: LIST_DELETE, visibleWhen: (row) => Boolean(row?.can_delete) },
      LIST_HISTORY,
    ],
    detailsActions: [SUBMIT, EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search regularization requests...',
    },
    emptyText: 'No regularization requests found.',
  }
);

export default MY_REGULARIZATION_REQUEST_CONFIG;
