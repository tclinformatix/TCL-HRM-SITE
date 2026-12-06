import {
  FEATURE_KEYS,
  defineModuleConfig,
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

export default ASSET_CATEGORY_CONFIG;
