import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ITEM_SUBCATEGORY_BASE_PATH } from '../utils/itemSubcategoryApi';

export const ITEM_SUB_CATEGORY_CONFIG = defineModuleConfig(FEATURE_KEYS.ITEM_SUB_CATEGORY, {
  title: 'Item Sub-Categories',
  subName: 'Inventory Management',
  modelName: 'Item Subcategory',
  apiBasePath: ITEM_SUBCATEGORY_BASE_PATH,
  recordLabel: (row) =>
    row?.code ? `${row.name} (${row.code})` : row?.name || `Subcategory #${row?.id ?? ''}`,
  bulkUpload: true,
  defaultPageSize: 20,
  filterKeys: ['erp_inv_subcat_category'],
  guideFilterAliases: {
    erp_inv_subcat_category: 'category_id',
  },
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by subcategory name or code…',
  emptyText: 'No Item Subcategories Found.',
  guideId: 'item-sub-category',
  detailGuideId: 'item-sub-category/detail',
});

export const ITEM_SUBCATEGORY_ITEMS_TAB = defineTabConfig(FEATURE_KEYS.ITEM, {
  key: 'items',
  label: 'Associated Items',
  icon: 'solar:box-broken',
  modelName: 'Item',
  recordLabel: (row) => (row?.sku ? `${row.name} (${row.sku})` : row?.name || `Item #${row?.id ?? ''}`),
  parentKey: 'sub_category_id',
  requiresParentEdit: false,
  bulkUpload: false,
  headerActions: [],
  listActions: [LIST_ACTIONS.VIEW],
  searchable: true,
  searchPlaceholder: 'Search items by name or SKU…',
  emptyText: 'No Items Found.',
});

export default ITEM_SUB_CATEGORY_CONFIG;
