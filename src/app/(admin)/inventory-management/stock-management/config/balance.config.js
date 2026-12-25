import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { STOCK_BALANCE_BASE_PATH } from '../utils/stock-managementApi';

export const STOCK_BALANCE_CONFIG = defineModuleConfig(FEATURE_KEYS.WAREHOUSE_STOCK_BALANCE, {
  title: 'Warehouse Stock Balance',
  subName: 'Inventory Management',
  modelName: 'Warehouse Stock Balance',
  apiBasePath: STOCK_BALANCE_BASE_PATH,
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_inv_stock_item',
    'erp_inv_stock_warehouse',
    'erp_inv_stock_status',
    'erp_inv_has_stock',
  ],
  guideFilterAliases: {
    erp_inv_stock_item: 'item',
    erp_inv_stock_warehouse: 'warehouse',
    erp_inv_stock_status: 'stock_status',
    erp_inv_has_stock: 'has_stock',
  },
  headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by item name or SKU…',
  emptyText: 'No stock balances found.',
  guideId: 'warehouse-stock-balance',
});

export default STOCK_BALANCE_CONFIG;
