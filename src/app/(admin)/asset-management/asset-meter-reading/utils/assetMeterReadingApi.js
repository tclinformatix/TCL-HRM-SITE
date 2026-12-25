import { createCrudApi } from '@/core';

export const ASSET_METER_READING_BASE_PATH = '/api/asset-management/asset-meter-log';
export const ASSET_METER_READING_UTILS_URL =
  '/api/asset-management/utils/asset-meter-log/utils/';

export const assetMeterReadingApi = createCrudApi(ASSET_METER_READING_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-asset-meter-history/',
  modelHistoryPath: '/get-asset-meter-model-history/',
  utilsUrl: ASSET_METER_READING_UTILS_URL,
  defaultPageSize: 10,
});

export default assetMeterReadingApi;
