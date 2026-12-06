import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ALL_ASSET_RETURN_REQUEST_BASE_PATH } from '../utils/assetReturnRequestApi';

export const ALL_ASSET_RETURN_REQUESTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ALL_ASSET_RETURN_REQUESTS,
  {
    title: 'All Asset Return Requests',
    subName: 'Asset Management',
    modelName: 'Asset Return Request',
    apiBasePath: ALL_ASSET_RETURN_REQUEST_BASE_PATH,
    idParam: 'pk',
    rowKey: 'pk',
    recordLabel: (row) =>
      row?.assignment?.asset_name
        ? `Return: ${row.assignment.asset_name}`
        : `Return Request #${row?.pk ?? ''}`,
    bulkUpload: false,
    defaultPageSize: 10,
    filterKeys: [
      'erp_asset_return_status',
      'erp_asset_category',
      'erp_asset_return_sub_category',
      'erp_asset_return_assignment',
    ],
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [DETAILS_ACTIONS.HISTORY],
    searchPlaceholder: 'Search by asset name, code, employee, reason…',
    emptyText: 'No Asset Return Requests Found.',
    guideId: 'all-asset-return-requests',
    detailGuideId: 'all-asset-return-requests/detail',
  }
);

export default ALL_ASSET_RETURN_REQUESTS_CONFIG;
