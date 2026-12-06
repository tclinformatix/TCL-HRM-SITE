import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { PROJECT_TYPE_BASE_PATH } from '../utils/projectTypeApi';

export const PROJECT_TYPES_CONFIG = defineModuleConfig(FEATURE_KEYS.PROJECT_TYPES, {
  title: 'Project Types',
  subName: 'Project Management',
  modelName: 'Project Type',
  apiBasePath: PROJECT_TYPE_BASE_PATH,
  recordLabel: (row) => row?.type_name || `Project Type #${row?.id ?? ''}`,
  bulkUpload: true,
  defaultPageSize: 10,
  filterKeys: [],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  extraPermissions: ['export'],
  searchPlaceholder: 'Search by type name…',
  emptyText: 'No Project Types Found.',
  guideId: 'project-types',
  detailGuideId: 'project-types/detail',
});

export default PROJECT_TYPES_CONFIG;
