import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_CATEGORY_BASE_PATH } from '../utils/assetCategoryApi';

export const ASSET_CATEGORY_CONFIG = defineModuleConfig(FEATURE_KEYS.ASSET_CATEGORY, {
  title: 'Asset Categories',
  subName: 'Asset Management',
  modelName: 'Asset Category',
  apiBasePath: ASSET_CATEGORY_BASE_PATH,
  recordLabel: 'name',
  bulkUpload: false,
  defaultPageSize: 20,
  filterKeys: [],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by Name, Code, Description, Residual, Rate…',
  emptyText: 'No Asset Categories Found.',
  guideId: 'asset-category',
  detailGuideId: 'asset-category/detail',
});

export const CATEGORY_SUB_CATEGORIES_TAB_CONFIG = defineTabConfig(
  FEATURE_KEYS.ASSET_SUB_CATEGORY,
  {
    key: 'sub-categories',
    label: 'Sub Categories',
    icon: 'solar:folder-open-broken',
    modelName: 'Asset Sub Category',
    recordLabel: 'name',
    parentKey: 'category_id',
    requiresParentEdit: false,
    bulkUpload: false,
    headerActions: [HEADER_ACTIONS.CREATE],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
    searchable: true,
    searchPlaceholder: 'Search sub-categories…',
    emptyText: 'No sub-categories found for this category.',
  }
);

export const CATEGORY_ASSETS_TAB_CONFIG = defineTabConfig(FEATURE_KEYS.ASSET, {
  key: 'assets',
  label: 'Assets',
  icon: 'solar:box-minimalistic-broken',
  modelName: 'Asset',
  recordLabel: (row) => row?.name || row?.asset_code || `#${row?.id ?? ''}`,
  parentKey: 'category_id',
  requiresParentEdit: false,
  bulkUpload: false,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  searchable: true,
  searchPlaceholder: 'Search assets…',
  emptyText: 'No assets found in this category.',
});

export default ASSET_CATEGORY_CONFIG;
