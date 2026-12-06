import {
  FEATURE_KEYS,
  defineModuleConfig,
  LIST_ACTIONS,
} from '@/core';
import { REQUISITION_BASE_PATH } from '../../requisition-list/utils/requisitionApi';

export const APPROVED_REQUISITIONS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.APPROVED_REQUISITIONS,
  {
    title: 'Approved Requisitions',
    modelName: 'Requisition',
    apiBasePath: REQUISITION_BASE_PATH,
    recordLabel: 'requisition_no',
    bulkUpload: false,
    defaultPageSize: 10,
    filterKeys: [
      'erp_requisition_project',
      'erp_requisition_priority',
      'erp_raised_for_po',
    ],
    headerActions: [],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    searchPlaceholder: 'Search by Requisition No, Description, Project No…',
    emptyText: 'No approved requisitions found.',
    guideId: 'approved-requisitions',
  }
);

export default APPROVED_REQUISITIONS_CONFIG;
