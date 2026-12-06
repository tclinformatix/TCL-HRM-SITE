import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { SUPPLIER_QUOTATION_BASE_PATH } from '../utils/supplierQuotationApi';

export const SUPPLIER_QUOTATION_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SUPPLIER_QUOTATION,
  {
    title: 'Supplier Quotation',
    subName: 'Procurement Management',
    modelName: 'Supplier Quotation',
    apiBasePath: SUPPLIER_QUOTATION_BASE_PATH,
    recordLabel: (row) => row?.quotation_no || 'Supplier Quotation',
    defaultPageSize: 10,
    filterKeys: [
      'erp_proc_sq_rfq',
      'erp_proc_sq_supplier',
      'erp_proc_sq_status',
      'date_from',
      'date_to',
    ],
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.CANCEL,
      DETAILS_ACTIONS.HISTORY,
    ],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.CANCEL,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search by Quotation No, Requisition No, Status…',
    emptyText: 'No Supplier Quotations found.',
    guideId: 'supplier-quotation',
  }
);

export default SUPPLIER_QUOTATION_CONFIG;
