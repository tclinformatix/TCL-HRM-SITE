import { createCrudApi } from '@/core';

export const MY_ASSET_REQUEST_BASE_PATH = '/api/asset-management/my-asset-request';
export const MY_ASSET_REQUEST_UTILS_URL =
  '/api/asset-management/utils/my-asset-request/utils/';

export const assetRequestApi = createCrudApi(MY_ASSET_REQUEST_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-asset-request-history/',
  modelHistoryPath: '/get-asset-request-model-history/',
  utilsUrl: MY_ASSET_REQUEST_UTILS_URL,
  defaultPageSize: 10,
  custom: ({ base, http }) => ({
    submit: (id) => http.post(`${base}/${id}/submit/`, {}),
    resubmit: (id) => http.post(`${base}/${id}/resubmit/`, {}),
  }),
});

export default assetRequestApi;
