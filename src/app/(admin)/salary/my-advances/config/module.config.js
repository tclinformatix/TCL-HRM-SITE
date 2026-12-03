import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, EDIT: LIST_EDIT, DELETE: LIST_DELETE } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, SUBMIT, DELETE: DETAIL_DELETE } = DETAILS_ACTIONS;

/**
 * Module Configuration: My Advances
 * Employee self-service portal for salary advance requests, portfolio tracking, and recovery schedules.
 */
export const MY_ADVANCES_CONFIG = defineModuleConfig(FEATURE_KEYS.MY_ADVANCES, {
  modelName: 'Salary Advance',
  apiBasePath: '/api/service_payroll/salary-advances/employee',
  hasDetailsPage: true,
  guideId: 'my-advances',
  headerActions: [CREATE],
  listActions: [VIEW, LIST_EDIT, LIST_DELETE],
  extraPermissions: ['submit'],
  detailsActions: [DETAIL_EDIT, SUBMIT, DETAIL_DELETE],
  filterKeys: ['status'],
  search: {
    param: 'search',
    placeholder: 'Search your advance requests...',
  },
});

export default MY_ADVANCES_CONFIG;
