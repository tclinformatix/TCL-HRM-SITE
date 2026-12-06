import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { PROJECT_WORK_BASE_PATH } from '../utils/projectWorkApi';

export const PROJECT_WORKS_CONFIG = defineModuleConfig(FEATURE_KEYS.PROJECT_WORKS, {
  title: 'Project Works',
  subName: 'Project Management',
  modelName: 'Project Work',
  apiBasePath: PROJECT_WORK_BASE_PATH,
  rowKey: 'project_work_id',
  hasDetailsPage: false,
  recordLabel: (row) => row?.project_work_name || row?.project_work_id || 'Project Work',
  bulkUpload: true,
  defaultPageSize: 10,
  filterKeys: ['erp_pm_project', 'erp_pm_project_work', 'erp_pm_project_work_status'],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  extraPermissions: ['export'],
  searchPlaceholder: 'Search by work name or project code…',
  emptyText: 'No Project Works Found.',
  guideId: 'project-works',
});

export default PROJECT_WORKS_CONFIG;
