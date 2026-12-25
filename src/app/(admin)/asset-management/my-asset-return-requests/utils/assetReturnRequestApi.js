import { createCrudApi } from '@/core';

export const MY_ASSET_RETURN_REQUEST_BASE_PATH =
  '/api/asset-management/my-asset-return-request';
export const MY_ASSET_RETURN_REQUEST_UTILS_URL =
  '/api/asset-management/utils/my-asset-return-request/utils/';

export const assetReturnRequestApi = createCrudApi(MY_ASSET_RETURN_REQUEST_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-asset-return-request-history/',
  modelHistoryPath: '/get-asset-return-request-model-history/',
  utilsUrl: MY_ASSET_RETURN_REQUEST_UTILS_URL,
  defaultPageSize: 10,
});

export default assetReturnRequestApi;
