import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { PROJECT_BASE_PATH } from '../utils/projectApi';

export const PROJECT_CONFIG = defineModuleConfig(FEATURE_KEYS.PROJECT, {
  title: 'Projects',
  subName: 'Project Management',
  modelName: 'Project',
  apiBasePath: PROJECT_BASE_PATH,
  idParam: 'projectId',
  rowKey: 'project_code',
  recordLabel: (row) =>
    row?.project_name
      ? `${row.project_name}${row.project_code ? ` (${row.project_code})` : ''}`
      : row?.project_code || 'Project',
  bulkUpload: true,
  defaultPageSize: 20,
  filterKeys: ['erp_pm_location', 'erp_pm_project_type', 'erp_pm_manager'],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [
    LIST_ACTIONS.VIEW,
    LIST_ACTIONS.EDIT,
    LIST_ACTIONS.DELETE,
    LIST_ACTIONS.HISTORY,
  ],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  extraPermissions: ['export'],
  detailsExtraPermissions: ['bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'],
  searchPlaceholder: 'Search by name, code, short name…',
  emptyText: 'No Projects Found.',
  guideId: 'project',
  detailGuideId: 'project/detail',
});

export default PROJECT_CONFIG;
