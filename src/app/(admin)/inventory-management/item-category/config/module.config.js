import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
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

export const ITEM_CATEGORY_SUBCATEGORIES_TAB = defineTabConfig(FEATURE_KEYS.ITEM_SUB_CATEGORY, {
  key: 'subcategories',
  label: 'Subcategories',
  icon: 'solar:folder-open-broken',
  modelName: 'Item Subcategory',
  recordLabel: (row) => (row?.code ? `${row.name} (${row.code})` : row?.name || `Subcategory #${row?.id ?? ''}`),
  parentKey: 'category_id',
  requiresParentEdit: false,
  bulkUpload: false,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchable: true,
  searchPlaceholder: 'Search subcategories by name or code…',
  emptyText: 'No Item Subcategories Found.',
});

export const ITEM_CATEGORY_ITEMS_TAB = defineTabConfig(FEATURE_KEYS.ITEM, {
  key: 'items',
  label: 'Items',
  icon: 'solar:box-broken',
  modelName: 'Item',
  recordLabel: (row) => (row?.sku ? `${row.name} (${row.sku})` : row?.name || `Item #${row?.id ?? ''}`),
  parentKey: 'category_id',
  requiresParentEdit: false,
  bulkUpload: false,
  headerActions: [],
  listActions: [LIST_ACTIONS.VIEW],
  searchable: true,
  searchPlaceholder: 'Search items by name or SKU…',
  emptyText: 'No Items Found.',
});

export default ITEM_CATEGORY_CONFIG;
