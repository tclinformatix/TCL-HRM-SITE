import {
  defineModuleConfig,
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';

export const BOQ_ITEMS_CONFIG = defineModuleConfig(FEATURE_KEYS.BOQ_ITEMS, {
  modelName: 'BOQ Item',
  title: 'Bill Of Quotation (BOQ) Items',
  subName: 'BOQ Management',
  basePath: '/project-management/boq-management/boq-items',
  apiBasePath: '/api/project-management/boq-management/boq-header-line-items',
  queryKey: 'boq-items',
  requireCompany: true,
  hasDetailsPage: false,
  bulkUpload: true,

  guideId: 'boq-items',

  filterKeys: [
    'erp_pm_project',
    'erp_boq_item_header',
    'erp_pm_work_type',
    'erp_boq_work_breakdown',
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
    placeholder: 'Search by item code, name, work breakdown, or description...',
  },

  recordLabel: (r) => r?.item_name || r?.work_breakdown_name || r?.code || 'BOQ Item',
  deleteMessage: 'Are you sure you want to delete this BOQ item?',
  emptyText: 'No BOQ items found.',
  selectCompanyText: 'Select a company to load BOQ items.',
});

export default BOQ_ITEMS_CONFIG;
