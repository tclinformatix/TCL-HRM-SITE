import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { REQUISITION_BASE_PATH } from '../utils/requisitionApi';

export const REQUISITION_LIST_CONFIG = defineModuleConfig(FEATURE_KEYS.REQUISITION_LIST, {
  title: 'Requisition List',
  modelName: 'Requisition',
  apiBasePath: REQUISITION_BASE_PATH,
  recordLabel: 'requisition_no',
  bulkUpload: false,
  defaultPageSize: 20,
  filterKeys: [
    'erp_requisition_project',
    'erp_requisition_status',
    'erp_requisition_priority',
    'erp_requisition_creator',
    'date_from',
    'date_to',
  ],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by Requisition No, Description, Project Code…',
  emptyText: 'No requisitions found.',
  guideId: 'requisition-list',
});

export default REQUISITION_LIST_CONFIG;
