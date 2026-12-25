import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { WORK_BREAKDOWN_BASE_PATH } from '../utils/workBreakdownApi';

export const WORK_BREAKDOWN_CONFIG = defineModuleConfig(FEATURE_KEYS.WORK_BREAKDOWN, {
  title: 'Work Breakdowns',
  subName: 'Project Management',
  modelName: 'Work Breakdown',
  apiBasePath: WORK_BREAKDOWN_BASE_PATH,
  recordLabel: (row) => row?.name || `Work Breakdown #${row?.id ?? ''}`,
  bulkUpload: true,
  defaultPageSize: 10,
  filterKeys: ['erp_pm_project', 'erp_pm_work_type', 'erp_pm_work_breakdown'],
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
  searchPlaceholder: 'Search by name, code, work type…',
  emptyText: 'No Work Breakdowns Found.',
  guideId: 'work-breakdown',
  detailGuideId: 'work-breakdown/detail',
});

export default WORK_BREAKDOWN_CONFIG;
