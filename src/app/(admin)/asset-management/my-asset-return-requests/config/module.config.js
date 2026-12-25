import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { MY_ASSET_RETURN_REQUEST_BASE_PATH } from '../utils/assetReturnRequestApi';

export const MY_ASSET_RETURN_REQUESTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MY_ASSET_RETURN_REQUESTS,
  {
    title: 'My Asset Return Requests',
    subName: 'Asset Management',
    modelName: 'Asset Return Request',
    apiBasePath: MY_ASSET_RETURN_REQUEST_BASE_PATH,
    idParam: 'id',
    rowKey: 'pk',
    recordLabel: (row) =>
      row?.assignment?.asset_name
        ? `Return: ${row.assignment.asset_name}`
        : `Return Request #${row?.pk ?? row?.id ?? ''}`,
    bulkUpload: false,
    defaultPageSize: 10,
    filterKeys: [
      'erp_asset_return_status',
      'erp_asset_category',
      'erp_asset_return_sub_category',
      'erp_asset_return_assignment',
    ],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
    detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
    searchPlaceholder: 'Search by asset name, code, condition, reason…',
    emptyText: 'No Asset Return Requests Found.',
    guideId: 'my-asset-return-requests',
    detailGuideId: 'my-asset-return-requests/detail',
  }
);

export default MY_ASSET_RETURN_REQUESTS_CONFIG;
