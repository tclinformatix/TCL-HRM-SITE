import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Resignation Requests
 * Self-service resignation module scoped to the logged-in employee (no company filter required).
 */
export const MY_RESIGNATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_RESIGNATION_REQUEST,
  {
    modelName: 'Resignation Request',
    recordLabel: (row) => row?.resignation_reason_display,
    apiBasePath: '/api/employee/employee/employee-resignation-requests',
    guideId: 'employee-resignation-request',
    requireCompany: false,
    headerActions: [CREATE],
    listActions: [VIEW],
    detailsActions: [EDIT, SUBMIT, CANCEL],
    filterKeys: ['status'],
    search: {
      param: 'search',
      placeholder: 'Search resignation requests...',
    },
    emptyText: 'No resignation requests found.',
  }
);

export default MY_RESIGNATION_CONFIG;
