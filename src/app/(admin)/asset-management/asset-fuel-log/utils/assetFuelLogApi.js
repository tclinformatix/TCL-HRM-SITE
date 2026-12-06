import { createCrudApi } from '@/core';

export const ASSET_FUEL_LOG_BASE_PATH = '/api/asset-management/asset-fuel-log';
export const ASSET_FUEL_LOG_UTILS_URL =
  '/api/asset-management/utils/asset-fuel-log/utils/';

export const assetFuelLogApi = createCrudApi(ASSET_FUEL_LOG_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-asset-fuel-history/',
  modelHistoryPath: '/get-asset-fuel-model-history/',
  utilsUrl: ASSET_FUEL_LOG_UTILS_URL,
  defaultPageSize: 10,
});

export default assetFuelLogApi;
