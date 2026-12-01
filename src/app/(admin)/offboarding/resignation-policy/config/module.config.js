import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY: LIST_HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Resignation Policy
 * Central module metadata, API paths, and query key.
 */
export const RESIGNATION_POLICY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RESIGNATION_POLICY,
  {
    modelName: 'Resignation Policy',
    recordLabel: 'notice_period_name',
    apiBasePath: '/api/employee/employee/company-resignation-policy-settings',
    guideId: 'company-resignation-policy-settings',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, LIST_HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: [],
    search: {
      param: 'search',
      placeholder: 'Search by notice period name...',
    },
    emptyText: 'No resignation policies found.',
  }
);

export default RESIGNATION_POLICY_CONFIG;
