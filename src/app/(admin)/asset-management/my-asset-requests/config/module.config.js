import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { MY_ASSET_REQUEST_BASE_PATH } from '../utils/assetRequestApi';

export const MY_ASSET_REQUESTS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.MY_ASSET_REQUESTS,
  {
    title: 'My Asset Requests',
    subName: 'Asset Management',
    modelName: 'Asset Request',
    apiBasePath: MY_ASSET_REQUEST_BASE_PATH,
    recordLabel: (row) =>
      row?.request_code
        ? `Request ${row.request_code}`
        : row?.sub_category?.name
          ? `${row.sub_category.name} (#${row?.id ?? ''})`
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
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      DETAILS_ACTIONS.RESUBMIT,
      DETAILS_ACTIONS.EDIT,
      DETAILS_ACTIONS.DELETE,
      DETAILS_ACTIONS.HISTORY,
    ],
    searchPlaceholder: 'Search by description, justification, category…',
    emptyText: 'No Asset Requests Found.',
    guideId: 'my-asset-requests',
    detailGuideId: 'my-asset-requests/detail',
  }
);

export default MY_ASSET_REQUESTS_CONFIG;
