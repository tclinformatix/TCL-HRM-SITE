import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ITEM_CATEGORY_BASE_PATH } from '../utils/itemCategoryApi';

export const ITEM_CATEGORY_CONFIG = defineModuleConfig(FEATURE_KEYS.ITEM_CATEGORY, {
  title: 'Item Categories',
  subName: 'Inventory Management',
  modelName: 'Item Category',
  apiBasePath: ITEM_CATEGORY_BASE_PATH,
  recordLabel: (row) => (row?.code ? `${row.name} (${row.code})` : row?.name || `Category #${row?.id ?? ''}`),
  bulkUpload: true,
  defaultPageSize: 20,
  filterKeys: ['erp_inv_parent_category', 'erp_inv_valuation_method', 'is_active'],
  guideFilterAliases: {
    erp_inv_parent_category: 'parent_id',
    erp_inv_valuation_method: 'valuation_method',
  },
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by category name or code…',
  emptyText: 'No Item Categories Found.',
  guideId: 'item-category',
  detailGuideId: 'item-category/detail',
});

export default ITEM_CATEGORY_CONFIG;
