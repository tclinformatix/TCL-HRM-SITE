import {
  defineModuleConfig,
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';

export const BOQ_MANAGEMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.BOQ_MANAGEMENT, {
  modelName: 'BOQ Header',
  title: 'Bill Of Quotation (BOQ) Management',
  subName: 'Project Management',
  basePath: '/project-management/boq-management',
  apiBasePath: '/api/project-management/boq-management/boq-header',
  queryKey: 'boq-headers',
  idParam: 'boqHeaderId',
  requireCompany: true,
  hasDetailsPage: true,
  bulkUpload: true,

  guideId: 'boq-management',
  detailGuideId: 'boq-management/detail',

  filterKeys: ['erp_pm_projects_paged', 'erp_boq_header_status'],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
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
    DETAILS_ACTIONS.DELETE,
    DETAILS_ACTIONS.HISTORY,
  ],
  detailsExtraPermissions: ['export'],

  search: {
    placeholder: 'Search by BOQ code, title, or project...',
  },

  recordLabel: (r) => r?.title || r?.code || 'BOQ Header',
  deleteMessage: 'Are you sure you want to delete this BOQ header?',
  emptyText: 'No BOQ headers found.',
  selectCompanyText: 'Select a company to load BOQ headers.',
});

export default BOQ_MANAGEMENT_CONFIG;
