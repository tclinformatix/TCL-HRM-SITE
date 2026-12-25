import {
  defineModuleConfig,
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';

export const BUDGET_ITEMS_CONFIG = defineModuleConfig(FEATURE_KEYS.BUDGET_ITEMS, {
  modelName: 'Budget Item',
  title: 'Budget Items',
  subName: 'Budget Management',
  basePath: '/project-management/budget-management/budget-items',
  apiBasePath: '/api/project-management/budgeting-and-estimation/boq-budgeting-line',
  queryKey: 'budget-items',
  requireCompany: true,
  hasDetailsPage: false,
  bulkUpload: true,

  guideId: 'budget-items',

  filterKeys: [
    'erp_pm_projects_paged',
    'erp_budget_line_boq_header',
    'erp_budget_line_boq_item',
    'erp_budget_line_header',
    'erp_budget_line_version',
  ],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [
    LIST_ACTIONS.EDIT,
    LIST_ACTIONS.HISTORY,
    LIST_ACTIONS.DELETE,
  ],
  extraPermissions: ['export'],

  search: {
    placeholder: 'Search by BOQ item type, item, category, or sub-category...',
  },

  recordLabel: (r) => r?.boq_item?.name || `#${r?.id || ''}`,
  deleteMessage: 'Are you sure you want to delete this budget item?',
  emptyText: 'No budget items found.',
  selectCompanyText: 'Select a company to view budget items.',
});

export default BUDGET_ITEMS_CONFIG;
