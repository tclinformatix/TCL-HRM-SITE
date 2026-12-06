import { FEATURE_KEYS, defineModuleConfig } from '@/core';
import { STOCK_ANALYTICS_BASE_PATH } from '../utils/stock-managementApi';

export const STOCK_ANALYTICS_CONFIG = defineModuleConfig(FEATURE_KEYS.STOCK_ANALYTICS, {
  title: 'Stock Analytics',
  subName: 'Inventory Management',
  modelName: 'Stock Analytics',
  apiBasePath: STOCK_ANALYTICS_BASE_PATH,
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  headerActions: [],
  listActions: [],
  guideId: 'stock-analytics',
});

export default STOCK_ANALYTICS_CONFIG;
