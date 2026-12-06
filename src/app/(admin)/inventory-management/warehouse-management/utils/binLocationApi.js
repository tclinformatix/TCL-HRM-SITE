import { createCrudApi } from '@/core';

export const BIN_LOCATION_BASE_PATH = '/api/inventory-management/bin-location';
export const BIN_LOCATION_UTILS_URL = `${BIN_LOCATION_BASE_PATH}/utils/`;

export const binLocationApi = createCrudApi(BIN_LOCATION_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-bin-locations/',
  detailPath: '/details/',
  createPath: '/create-bin-location/',
  updatePath: '/update-bin-location/',
  deletePath: '/delete-bin-location/',
  updateMethod: 'patch',
  historyPath: '/get-bin-location-history/',
  modelHistoryPath: '/get-bin-location-model-history/',
  utilsUrl: BIN_LOCATION_UTILS_URL,
  defaultPageSize: 20,
  custom: ({ base, http: client }) => ({
    toggleStatus: (id) => client.patch(`${base}/${id}/toggle-status/`),
  }),
});

export default binLocationApi;
