import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Termination Policy
 * Central module metadata, API paths, and query key.
 */
export const TERMINATION_POLICY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.TERMINATION_POLICY,
  {
    modelName: 'Termination Policy',
    recordLabel: 'notice_period_name',
    apiBasePath: '/api/employee/employee/company-termination-policy-settings',
    guideId: 'company-termination-policy-settings',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: [],
    search: {
      param: 'search',
      placeholder: 'Search by notice period name...',
    },
    emptyText: 'No termination policies found.',
  }
);

export default TERMINATION_POLICY_CONFIG;

