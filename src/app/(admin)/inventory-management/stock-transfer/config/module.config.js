import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { STOCK_TRANSFER_BASE_PATH } from '../utils/stockTransferApi';

export const STOCK_TRANSFER_CONFIG = defineModuleConfig(FEATURE_KEYS.STOCK_TRANSFER, {
  title: 'Stock Transfer',
  subName: 'Inventory Management',
  modelName: 'Stock Transfer',
  apiBasePath: STOCK_TRANSFER_BASE_PATH,
  recordLabel: (row) =>
    row?.transfer_no ? `Transfer ${row.transfer_no}` : `Stock Transfer #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_inv_transfer_src_wh',
    'erp_inv_transfer_dest_wh',
    'erp_inv_transfer_status',
    'erp_inv_reversed',
    'erp_inv_date_from',
    'erp_inv_date_to',
  ],
  guideFilterAliases: {
    erp_inv_transfer_src_wh: 'source_warehouse',
    erp_inv_transfer_dest_wh: 'destination_warehouse',
    erp_inv_transfer_status: 'status',
    erp_inv_reversed: 'is_reversed',
    erp_inv_date_from: 'date_from',
    erp_inv_date_to: 'date_to',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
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
  extraPermissions: ['submit', 'protected', 'reverse', 'export'],
  detailsExtraPermissions: ['submit', 'protected', 'reverse', 'export'],
  searchPlaceholder: 'Search by transfer no, status…',
  emptyText: 'No Stock Transfers Found.',
  guideId: 'stock-transfer',
  detailGuideId: 'stock-transfer/detail',
});

export default STOCK_TRANSFER_CONFIG;
