import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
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

export const WORK_TYPE_BREAKDOWNS_TAB = defineTabConfig(FEATURE_KEYS.WORK_BREAKDOWN, {
  key: 'work_type_breakdowns',
  label: 'Associated Work Breakdowns',
  modelName: 'Work Breakdown',
  icon: 'solar:folder-open-broken',
  parentKey: 'work_type_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  defaultPageSize: 10,
  searchPlaceholder: 'Search associated work breakdowns…',
  emptyText: 'No associated work breakdowns found for this work type.',
  headerActions: ['create'],
  listActions: ['delete', 'history'],
});

export default WORK_TYPE_CONFIG;
