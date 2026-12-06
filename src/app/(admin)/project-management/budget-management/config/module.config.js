import {
  defineModuleConfig,
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';

export const BUDGET_MANAGEMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.BUDGET_MANAGEMENT, {
  modelName: 'Budget',
  title: 'Budget Management',
  subName: 'Project Management',
  basePath: '/project-management/budget-management',
  apiBasePath: '/api/project-management/budgeting-and-estimation/boq-budgeting-header',
  queryKey: 'budget-headers',
  idParam: 'budgetHeaderId',
  requireCompany: true,
  hasDetailsPage: true,
  bulkUpload: false,

  guideId: 'budget-management',
  detailGuideId: 'budget-management/detail',

  filterKeys: ['erp_pm_projects_paged', 'erp_budget_status'],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [
    LIST_ACTIONS.VIEW,
    LIST_ACTIONS.EDIT,
    LIST_ACTIONS.HISTORY,
    LIST_ACTIONS.DELETE,
  ],
  extraPermissions: ['export'],
  detailsActions: [
    DETAILS_ACTIONS.EDIT,
    DETAILS_ACTIONS.SUBMIT,
    DETAILS_ACTIONS.RESUBMIT,
    DETAILS_ACTIONS.REVISE,
    DETAILS_ACTIONS.DELETE,
    DETAILS_ACTIONS.HISTORY,
  ],
  detailsExtraPermissions: ['analysis', 'export', 'submit', 'resubmit'],

  search: {
    placeholder: 'Search by BOQ Header Code, Title, or Project Code...',
  },

  recordLabel: (r) => r?.title || r?.boq_header_code || 'Budgeting Header',
  deleteMessage: 'Are you sure you want to delete this budgeting header?',
  emptyText: 'No budgeting headers found.',
  selectCompanyText: 'Select a company to view budgeting headers.',
});

export default BUDGET_MANAGEMENT_CONFIG;
