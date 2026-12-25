import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_SIGNATORY_BASE_PATH } from '../utils/assetSubCategorySignatoryApi';

export const ASSET_SIGNATORY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ASSET_SUBCATEGORY_SIGNATORY,
  {
    title: 'Asset Sub Category Signatories',
    subName: 'Asset Management',
    modelName: 'Asset Sub Category Signatory',
    apiBasePath: ASSET_SIGNATORY_BASE_PATH,
    recordLabel: 'name',
    bulkUpload: false,
    defaultPageSize: 20,
    filterKeys: ['erp_asset_sig_category', 'erp_asset_sig_sub_category'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
    detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
    searchPlaceholder: 'Search approval layers…',
    emptyText: 'Select company, category, and sub-category to load approval layers.',
    guideId: 'asset-subcategory-signatory',
    detailGuideId: 'asset-subcategory-signatory/detail',
  }
);

export default ASSET_SIGNATORY_CONFIG;
