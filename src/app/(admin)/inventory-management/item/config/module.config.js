import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ITEM_BASE_PATH } from '../utils/itemApi';

export const ITEM_CONFIG = defineModuleConfig(FEATURE_KEYS.ITEM, {
  title: 'Items',
  subName: 'Inventory Management',
  modelName: 'Item',
  apiBasePath: ITEM_BASE_PATH,
  recordLabel: (row) => (row?.sku ? `${row.name} (${row.sku})` : row?.name || `Item #${row?.id ?? ''}`),
  bulkUpload: true,
  defaultPageSize: 20,
  filterKeys: [
    'erp_inv_item_category',
    'erp_inv_item_sub_category',
    'is_active',
    'erp_inv_is_stock_item',
    'erp_inv_is_service',
    'erp_inv_is_producible',
    'erp_inv_is_tool',
  ],
  guideFilterAliases: {
    erp_inv_item_category: 'category_id',
    erp_inv_item_sub_category: 'sub_category_id',
    erp_inv_is_stock_item: 'is_stock_item',
    erp_inv_is_service: 'is_service',
    erp_inv_is_producible: 'is_producible',
    erp_inv_is_tool: 'is_tool',
  },
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [
    LIST_ACTIONS.VIEW,
    LIST_ACTIONS.CLONE,
    LIST_ACTIONS.DELETE,
    LIST_ACTIONS.HISTORY,
  ],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  extraPermissions: ['update'],
  searchPlaceholder: 'Search by item name or SKU…',
  emptyText: 'No Items Found.',
  guideId: 'item',
  detailGuideId: 'item/detail',
});

export default ITEM_CONFIG;
