import { createCrudApi } from '@/core';

export const SERIAL_BASE_PATH = '/api/inventory-management/serial';
export const SERIAL_UTILS_URL = `${SERIAL_BASE_PATH}/utils/`;

export const serialApi = createCrudApi(SERIAL_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  utilsUrl: SERIAL_UTILS_URL,
  defaultPageSize: 20,
});

export default serialApi;
