import { FEATURE_KEYS, defineModuleConfig } from '@/core';
import { STOCK_LEDGER_BASE_PATH } from '../utils/stock-managementApi';

export const STOCK_LEDGER_CONFIG = defineModuleConfig(FEATURE_KEYS.INVENTORY_STOCK_LEDGER, {
  title: 'Inventory Stock Ledger',
  subName: 'Inventory Management',
  modelName: 'Inventory Stock Ledger',
  apiBasePath: STOCK_LEDGER_BASE_PATH,
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_inv_stock_item',
    'erp_inv_stock_warehouse',
    'erp_inv_movement_type',
    'erp_inv_stock_status',
    'erp_inv_stock_grn',
    'erp_inv_date_from',
    'erp_inv_date_to',
    'erp_inv_is_reversal',
  ],
  guideFilterAliases: {
    erp_inv_stock_item: 'item',
    erp_inv_stock_warehouse: 'warehouse',
    erp_inv_movement_type: 'movement_type',
    erp_inv_stock_status: 'stock_status',
    erp_inv_stock_grn: 'grn',
    erp_inv_date_from: 'date_from',
    erp_inv_date_to: 'date_to',
    erp_inv_is_reversal: 'is_reversal',
  },
  headerActions: [],
  listActions: [],
  searchPlaceholder: 'Search by item name or SKU…',
  emptyText: 'No stock ledger entries found.',
  guideId: 'inventory-stock-ledger',
});

export default STOCK_LEDGER_CONFIG;
