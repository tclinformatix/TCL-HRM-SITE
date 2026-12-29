import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS, defineModuleConfig, FEATURE_KEYS } from '@/core';

/**
 * Module Configuration: Onboarding Requests
 *
 * New employees and changes to existing ones wait here until the
 * "Employee Onboarding" signatories decide.
 */
export const ONBOARDING_REQUESTS_CONFIG = defineModuleConfig(FEATURE_KEYS.ONBOARDING_REQUESTS, {
  modelName: 'Onboarding Request',
  title: 'Onboarding Requests',
  apiBasePath: '/api/employee/employee/employee-onboarding-requests',
  basePath: '/employee-onboarding/onboarding-requests',
  requireCompany: true,
  hasDetailsPage: true,
  defaultPageSize: 20,
  headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.HISTORY],
  extraPermissions: ['update'],
  filterKeys: ['status', 'onboarding_request_type', 'onboarding_request_source'],
  defaultCollapsedFilters: false,
  guideId: 'onboarding-requests',
  detailGuideId: 'onboarding-requests/detail',
  guideFilterAliases: {
    company: 'onboarding-requests.filter.company',
    status: 'onboarding-requests.filter.status',
    onboarding_request_type: 'onboarding-requests.filter.request_type',
    onboarding_request_source: 'onboarding-requests.filter.source',
  },
  recordLabel: (row) =>
    row?.id ? `Request #${row.id} - ${row.employee_name || row.employee_code}` : 'Onboarding Request',
  search: {
    param: 'search',
    placeholder: 'Search by employee ID, employee name or submitter...',
  },
  emptyText: 'No onboarding requests found.',
});

export const onboardingRequestUrl = (id, companyId) =>
  `${ONBOARDING_REQUESTS_CONFIG.basePath}/${id}${companyId ? `?company=${companyId}` : ''}`;

export default ONBOARDING_REQUESTS_CONFIG;
