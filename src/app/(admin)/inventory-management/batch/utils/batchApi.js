import { createCrudApi } from '@/core';

export const BATCH_BASE_PATH = '/api/inventory-management/batch';
export const BATCH_UTILS_URL = `${BATCH_BASE_PATH}/utils/`;

export const batchApi = createCrudApi(BATCH_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  utilsUrl: BATCH_UTILS_URL,
  defaultPageSize: 20,
});

export default batchApi;
