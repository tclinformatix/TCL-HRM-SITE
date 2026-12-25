import { createCrudApi, normalizeParams } from '@/core';

export const ASSET_WORK_LOG_BASE_PATH = '/api/asset-management/asset-work-log';
export const ASSET_WORK_LOG_UTILS_URL =
  '/api/asset-management/utils/asset-work-log/utils/';

export const assetWorkLogApi = createCrudApi(ASSET_WORK_LOG_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-asset-work-log-history/',
  modelHistoryPath: '/get-asset-work-log-model-history/',
  utilsUrl: ASSET_WORK_LOG_UTILS_URL,
  defaultPageSize: 10,
  custom: ({ http }) => ({
    /**
     * Loads the selected asset's meter readings and fuel logs via explicit
     * MetadataBuilder `add_value` flags (`asset_meter_reading=true`, `asset_fuel_log=true`).
     */
    getAssetDependencies: (companyId, assetId) =>
      http.get(ASSET_WORK_LOG_UTILS_URL, {
        params: normalizeParams({
          company_id: companyId,
          asset_id: assetId,
          asset_meter_reading: 'true',
          asset_fuel_log: 'true',
        }),
      }),
  }),
});

export default assetWorkLogApi;
