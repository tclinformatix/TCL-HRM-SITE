import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { WORK_TYPE_BASE_PATH } from '../utils/workTypeApi';

export const WORK_TYPE_CONFIG = defineModuleConfig(FEATURE_KEYS.WORK_TYPE, {
  title: 'Work Types',
  subName: 'Project Management',
  modelName: 'Work Type',
  apiBasePath: WORK_TYPE_BASE_PATH,
  recordLabel: (row) => row?.work_type || `Work Type #${row?.id ?? ''}`,
  bulkUpload: true,
  defaultPageSize: 10,
  filterKeys: ['erp_pm_project'],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  extraPermissions: ['export'],
  searchPlaceholder: 'Search by work type or project code…',
  emptyText: 'No Work Types Found.',
  guideId: 'work-type',
  detailGuideId: 'work-type/detail',
});

export default WORK_TYPE_CONFIG;
