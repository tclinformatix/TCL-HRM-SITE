import { createCrudApi } from '@/core';

export const ALL_ASSET_RETURN_REQUEST_BASE_PATH =
  '/api/asset-management/asset-return-request';
export const ALL_ASSET_RETURN_REQUEST_UTILS_URL =
  '/api/asset-management/utils/asset-return-request/utils/';

export const assetReturnRequestApi = createCrudApi(ALL_ASSET_RETURN_REQUEST_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  includeCreate: false,
  includeUpdate: false,
  includeDelete: false,
  historyPath: '/get-asset-return-request-history/',
  modelHistoryPath: '/get-asset-return-request-model-history/',
  utilsUrl: ALL_ASSET_RETURN_REQUEST_UTILS_URL,
  defaultPageSize: 10,
});

export default assetReturnRequestApi;
