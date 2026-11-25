import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Encashment Management (HR View)
 * Allows HR to manage leave encashments across all employees in companies.
 */
export const HR_ENCASHMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.HR_ENCASHMENT,
  {
    modelName: 'Encashment Request',
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (#${row.id})`
        : `#${row?.id}`,
    apiBasePath: '/api/service_leave_management/leave-encashment-management',
    guideId: 'hr-encashment',
    filterKeys: ['employee', 'status', 'year'],
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [SUBMIT, CANCEL, EDIT, DETAIL_HISTORY],
    search: {
      param: 'search',
      placeholder: 'Search by employee name, ID...',
    },
    emptyText: 'No encashment records found.',
  }
);

export default HR_ENCASHMENT_CONFIG;
