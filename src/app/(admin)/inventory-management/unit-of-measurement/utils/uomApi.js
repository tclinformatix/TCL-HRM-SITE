import { createCrudApi, createBulkApi } from '@/core';

export const UOM_BASE_PATH = '/api/inventory-management/uom';
export const UOM_UTILS_URL = `${UOM_BASE_PATH}/utils/`;

export const uomApi = createCrudApi(UOM_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-uoms/',
  detailPath: '/details/',
  createPath: '/create-uom/',
  updatePath: '/update-uom/',
  deletePath: '/delete-uom/',
  updateMethod: 'patch',
  historyPath: '/get-uom-history/',
  modelHistoryPath: '/get-uom-model-history/',
  utilsUrl: UOM_UTILS_URL,
  defaultPageSize: 20,
});

export const uomBulkApi = createBulkApi(`${UOM_BASE_PATH}/bulk`);

export default uomApi;
