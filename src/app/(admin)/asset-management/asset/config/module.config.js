import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_BASE_PATH } from '../utils/assetApi';

export const ASSET_CONFIG = defineModuleConfig(FEATURE_KEYS.ASSET, {
  title: 'Assets',
  subName: 'Asset Management',
  modelName: 'Asset',
  apiBasePath: ASSET_BASE_PATH,
  recordLabel: (row) =>
    row?.name && row?.asset_code
      ? `${row.name} (${row.asset_code})`
      : row?.name || row?.asset_code || `Asset #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_asset_status',
    'erp_asset_list_category',
    'erp_asset_list_sub_category',
    'erp_asset_location',
    'erp_asset_project',
    'erp_asset_custodian',
    'purchase_start_date',
    'purchase_end_date',
  ],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder:
    'Search by code, name, category, sub-category, custodian, location, project, status…',
  emptyText: 'No Assets Found.',
  guideId: 'asset',
  detailGuideId: 'asset/detail',
});

export default ASSET_CONFIG;
