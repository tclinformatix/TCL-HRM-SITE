import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { PO_BASE_PATH } from '../utils/purchaseOrderApi';

export const PURCHASE_ORDER_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PURCHASE_ORDER,
  {
    title: 'Purchase Orders',
    subName: 'Procurement Management',
    modelName: 'Purchase Order',
    apiBasePath: PO_BASE_PATH,
    recordLabel: (row) => row?.po_no || 'Purchase Order',
    defaultPageSize: 10,
    filterKeys: [
      'erp_proc_po_status',
      'erp_proc_po_supplier',
      'erp_proc_po_rfq',
      'erp_proc_po_raised',
      'erp_proc_po_creation_type',
      'erp_proc_po_settlement_mode',
      'date_from',
      'date_to',
    ],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      DETAILS_ACTIONS.RESUBMIT,
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.CANCEL,
      DETAILS_ACTIONS.EXPORT,
      DETAILS_ACTIONS.EXCEL_EXPORT,
      DETAILS_ACTIONS.HISTORY,
    ],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.RESUBMIT,
      PERMISSIONS.CANCEL,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.RESUBMIT,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REJECT,
      PERMISSIONS.CANCEL,
      PERMISSIONS.EXPORT,
      PERMISSIONS.EXCEL_EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search by PO No, Requisition No…',
    emptyText: 'No Purchase Orders found.',
    guideId: 'purchase-order',
  }
);

export default PURCHASE_ORDER_CONFIG;
