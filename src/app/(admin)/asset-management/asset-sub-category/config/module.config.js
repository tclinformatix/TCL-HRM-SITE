import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_SUB_CATEGORY_BASE_PATH } from '../utils/assetSubCategoryApi';

export const ASSET_SUB_CATEGORY_CONFIG = defineModuleConfig(FEATURE_KEYS.ASSET_SUB_CATEGORY, {
  title: 'Asset Sub Categories',
  subName: 'Asset Management',
  modelName: 'Asset Sub Category',
  apiBasePath: ASSET_SUB_CATEGORY_BASE_PATH,
  recordLabel: 'name',
  bulkUpload: false,
  defaultPageSize: 20,
  filterKeys: ['erp_asset_category'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by Category, Name, Sub Category code, Description…',
  emptyText: 'No Asset Sub Categories Found.',
  guideId: 'asset-sub-category',
  detailGuideId: 'asset-sub-category/detail',
});

export const SUB_CATEGORY_ASSETS_TAB_CONFIG = defineTabConfig(FEATURE_KEYS.ASSET, {
  key: 'assets',
  label: 'Assets',
  icon: 'solar:box-minimalistic-broken',
  modelName: 'Asset',
  recordLabel: (row) => row?.name || row?.asset_code || `#${row?.id ?? ''}`,
  parentKey: 'sub_category_id',
  requiresParentEdit: false,
  bulkUpload: false,
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  searchable: true,
  searchPlaceholder: 'Search assets…',
  emptyText: 'No assets found in this sub-category.',
});

export default ASSET_SUB_CATEGORY_CONFIG;
