import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { RAISED_REQUISITION_BASE_PATH } from '../utils/raisedRequisitionApi';

export const RAISED_REQUISITION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.RAISED_REQUISITIONS_FOR_PURCHASE,
  {
    title: 'Raised Requisitions For Purchase',
    subName: 'Procurement Management',
    modelName: 'Raised Requisition',
    apiBasePath: RAISED_REQUISITION_BASE_PATH,
    recordLabel: (row) =>
      row?.requisition_no_display || row?.raise_no || 'Raised Requisition',
    defaultPageSize: 10,
    filterKeys: [
      'erp_proc_raised_status',
      'erp_proc_raised_requisition',
      'date_from',
      'date_to',
    ],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
    detailsActions: [
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.DELETE,
      DETAILS_ACTIONS.HISTORY,
    ],
    searchPlaceholder: 'Search by Requisition No, Project...',
    emptyText: 'No raised requisitions found.',
    guideId: 'raised-requisitions-for-purchase',
  }
);

export default RAISED_REQUISITION_CONFIG;
