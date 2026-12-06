import { FEATURE_KEYS, defineModuleConfig } from '@/core';
import { STOCK_BALANCE_BASE_PATH } from '../utils/stock-managementApi';

export { STOCK_BALANCE_CONFIG } from './balance.config';
export { STOCK_LEDGER_CONFIG } from './ledger.config';
export { STOCK_ANALYTICS_CONFIG } from './analytics.config';

export const STOCK_MANAGEMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.STOCK_MANAGEMENT, {
  title: 'Stock Management',
  subName: 'Inventory Management',
  modelName: 'Stock Management',
  apiBasePath: STOCK_BALANCE_BASE_PATH,
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  headerActions: [],
  listActions: [],
  guideId: 'stock-management',
});

export default STOCK_MANAGEMENT_CONFIG;
