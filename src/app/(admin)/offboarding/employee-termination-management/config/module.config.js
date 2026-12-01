import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT, SUBMIT, CANCEL, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Termination Management
 * Automatically inherits featureName, title, subName, basePath, actions,
 * and canonical queryKey from FEATURES_REGISTRY for complete DRY compliance.
 */
export const TERMINATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_TERMINATION_MANAGEMENT,
  {
    modelName: 'Termination Record',
    recordLabel: (row) => row?.employee_details?.employee_full_name,
    apiBasePath: '/api/employee/employee/employee-termination-management',
    guideId: 'employee-termination-management',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [EDIT, SUBMIT, CANCEL, DETAIL_HISTORY],
    filterKeys: ['employee', 'termination_type', 'termination_reason', 'termination_policy', 'status'],
    search: {
      param: 'search',
      placeholder: 'Search by employee name or ID...',
    },
    emptyText: 'No termination records found.',
  }
);

export default TERMINATION_CONFIG;

