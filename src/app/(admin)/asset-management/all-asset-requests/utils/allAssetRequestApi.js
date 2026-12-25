import { createCrudApi } from '@/core';

export const ALL_ASSET_REQUEST_BASE_PATH = '/api/asset-management/asset-request';
export const ALL_ASSET_REQUEST_UTILS_URL =
  '/api/asset-management/utils/asset-request/utils/';

export const allAssetRequestApi = createCrudApi(ALL_ASSET_REQUEST_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  includeCreate: false,
  includeUpdate: false,
  includeDelete: false,
  historyPath: '/get-asset-request-history/',
  modelHistoryPath: '/get-asset-request-model-history/',
  utilsUrl: ALL_ASSET_REQUEST_UTILS_URL,
  defaultPageSize: 10,
  custom: ({ base, http }) => ({
    assign: (requestId, payload) => http.post(`${base}/${requestId}/assign/`, payload),
    remove: (assignmentId) => http.post(`${base}/${assignmentId}/remove/`, {}),
  }),
});

export default allAssetRequestApi;
