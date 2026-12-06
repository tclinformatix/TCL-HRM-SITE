import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ALL_ASSET_REQUEST_BASE_PATH } from '../utils/allAssetRequestApi';

export const ALL_ASSET_REQUESTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ALL_ASSET_REQUESTS,
  {
    title: 'All Asset Requests',
    subName: 'Asset Management',
    modelName: 'Asset Request',
    apiBasePath: ALL_ASSET_REQUEST_BASE_PATH,
    recordLabel: (row) =>
      row?.request_code
        ? `Request ${row.request_code}`
        : row?.requester?.employee_name
          ? `${row.requester.employee_name} (#${row?.id ?? ''})`
          : `Asset Request #${row?.id ?? ''}`,
    bulkUpload: false,
    defaultPageSize: 10,
    filterKeys: [
      'erp_asset_request_status',
      'erp_asset_request_type',
      'erp_asset_duration_type',
      'erp_asset_category',
      'erp_asset_request_sub_category',
      'erp_asset_project',
    ],
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [DETAILS_ACTIONS.HISTORY],
    extraPermissions: ['assign'],
    detailsExtraPermissions: ['assign', 'delete'],
    searchPlaceholder: 'Search by employee, description, category…',
    emptyText: 'No Asset Requests Found.',
    guideId: 'all-asset-requests',
    detailGuideId: 'all-asset-requests/detail',
  }
);

export default ALL_ASSET_REQUESTS_CONFIG;
