import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { RFQ_BASE_PATH } from '../utils/rfqApi';

export const RFQ_CONFIG = defineModuleConfig(
  FEATURE_KEYS.REQUEST_FOR_QUOTATION,
  {
    title: 'Request For Quotation (RFQ)',
    subName: 'Procurement Management',
    modelName: 'RFQ',
    apiBasePath: RFQ_BASE_PATH,
    recordLabel: (row) => row?.rfq_no || 'RFQ',
    defaultPageSize: 10,
    filterKeys: [
      'erp_proc_rfq_status',
      'erp_proc_rfq_supplier',
      'erp_proc_rfq_raised_req',
      'erp_proc_rfq_po',
      'date_from',
      'date_to',
    ],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [
      DETAILS_ACTIONS.PUBLISH,
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.CANCEL,
      DETAILS_ACTIONS.HISTORY,
    ],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
      PERMISSIONS.PUBLISH,
      PERMISSIONS.CANCEL,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
      PERMISSIONS.PUBLISH,
      PERMISSIONS.CANCEL,
    ],
    searchPlaceholder: 'Search by RFQ No, Requisition No…',
    emptyText: 'No RFQs found.',
    guideId: 'request-for-quotation',
  }
);

export default RFQ_CONFIG;
