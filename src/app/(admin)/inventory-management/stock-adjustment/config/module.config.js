import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { STOCK_ADJUSTMENT_BASE_PATH } from '../utils/stockAdjustmentApi';

export const STOCK_ADJUSTMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.STOCK_ADJUSTMENT, {
  title: 'Stock Adjustment',
  subName: 'Inventory Management',
  modelName: 'Stock Adjustment',
  apiBasePath: STOCK_ADJUSTMENT_BASE_PATH,
  recordLabel: (row) =>
    row?.adjustment_no ? `Adjustment ${row.adjustment_no}` : `Stock Adjustment #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_inv_adj_warehouse',
    'erp_inv_adj_status',
    'erp_inv_reversed',
    'erp_inv_adj_reason',
    'erp_inv_date_from',
    'erp_inv_date_to',
  ],
  guideFilterAliases: {
    erp_inv_adj_warehouse: 'warehouse',
    erp_inv_adj_status: 'status',
    erp_inv_reversed: 'is_reversed',
    erp_inv_adj_reason: 'reason_code',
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
  searchPlaceholder: 'Search by adjustment no, status…',
  emptyText: 'No Stock Adjustments Found.',
  guideId: 'stock-adjustment',
  detailGuideId: 'stock-adjustment/detail',
});

export default STOCK_ADJUSTMENT_CONFIG;
