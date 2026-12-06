import { createCrudApi } from '@/core';

export const WAREHOUSE_BASE_PATH = '/api/inventory-management/warehouse';
export const WAREHOUSE_UTILS_URL = `${WAREHOUSE_BASE_PATH}/utils/`;

export const warehouseApi = createCrudApi(WAREHOUSE_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-warehouses/',
  detailPath: '/details/',
  createPath: '/create-warehouse/',
  updatePath: '/update-warehouse/',
  deletePath: '/delete-warehouse/',
  updateMethod: 'patch',
  historyPath: '/get-warehouse-history/',
  modelHistoryPath: '/get-warehouse-model-history/',
  utilsUrl: WAREHOUSE_UTILS_URL,
  defaultPageSize: 20,
  custom: ({ base, http: client }) => ({
    toggleStatus: (id) => client.patch(`${base}/${id}/toggle-status/`),
  }),
});

export default warehouseApi;
