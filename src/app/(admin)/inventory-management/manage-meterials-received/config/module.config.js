import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { GRN_BASE_PATH, grnApi } from '../utils/grnApi';

export const MANAGE_METERIALS_RECEIVED_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MANAGE_METERIALS_RECEIVED,
  {
    title: 'Materials Received Management',
    subName: 'Inventory Management',
    modelName: 'Goods Receipt Note',
    apiBasePath: GRN_BASE_PATH,
    recordLabel: (row) =>
      row?.grn_no ? `GRN ${row.grn_no}` : `Materials Received #${row?.id ?? ''}`,
    bulkUpload: true,
    defaultPageSize: 20,
    filterKeys: [
      'erp_inv_grn_po_lookup',
      'erp_inv_grn_req_lookup',
      'erp_inv_grn_supplier_lookup',
      'erp_inv_grn_warehouse',
      'erp_inv_grn_status',
      'erp_inv_reversed',
      'erp_inv_date_from',
      'erp_inv_date_to',
    ],
    filterLookups: {
      erp_inv_grn_po_lookup: (params) =>
        grnApi.lookups.purchaseOrders({ ...params, context: 'filter' }),
      erp_inv_grn_req_lookup: (params) =>
        grnApi.lookups.requisitions({ ...params, context: 'filter' }),
      erp_inv_grn_supplier_lookup: (params) =>
        grnApi.lookups.suppliers({ ...params, context: 'filter' }),
    },
    guideFilterAliases: {
      erp_inv_grn_po_lookup: 'purchase_order',
      erp_inv_grn_req_lookup: 'requisition',
      erp_inv_grn_supplier_lookup: 'supplier',
      erp_inv_grn_warehouse: 'warehouse',
      erp_inv_grn_status: 'status',
      erp_inv_reversed: 'is_reversed',
      erp_inv_date_from: 'date_from',
      erp_inv_date_to: 'date_to',
    },
    // Multi-mode creation dropdown is rendered cleanly in extraActions
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [
      LIST_ACTIONS.VIEW,
      LIST_ACTIONS.DELETE,
      LIST_ACTIONS.EXPORT,
      LIST_ACTIONS.HISTORY,
    ],
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.EXPORT,
      DETAILS_ACTIONS.DELETE,
      DETAILS_ACTIONS.REVERSE,
      DETAILS_ACTIONS.HISTORY,
    ],
    extraPermissions: [
      'create',
      'submit',
      'protected',
      'reverse',
      'export',
      'bulk-upload-excel',
      'bulk-upload-csv',
      'bulk-upload-json',
      'bulk-submit',
    ],
    detailsExtraPermissions: ['submit', 'protected', 'reverse', 'export'],
    searchPlaceholder: 'Search by GRN no, PO no, challan, shop…',
    emptyText: 'No Materials Received Records Found.',
    guideId: 'manage-meterials-received',
    detailGuideId: 'manage-meterials-received/detail',
  }
);

export default MANAGE_METERIALS_RECEIVED_CONFIG;
