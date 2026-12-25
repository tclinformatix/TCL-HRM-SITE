import { createCrudApi } from '@/core';

export const PHYSICAL_COUNT_BASE_PATH = '/api/inventory-management/adjustment/physical-count';
export const PHYSICAL_COUNT_UTILS_URL = `${PHYSICAL_COUNT_BASE_PATH}/utils/`;

export const physicalCountApi = createCrudApi(PHYSICAL_COUNT_BASE_PATH, {
  service: 'erp',
  utilsUrl: PHYSICAL_COUNT_UTILS_URL,
  updateMethod: 'patch',
  custom: ({ base, http: client }) => ({
    getUtils: (paramsOrCompanyId = {}, warehouseId = '') => {
      const params =
        paramsOrCompanyId && typeof paramsOrCompanyId === 'object'
          ? paramsOrCompanyId
          : {
              ...(paramsOrCompanyId
                ? {
                    company_id: paramsOrCompanyId,
                    static: 'true',
                    warehouses: 'true',
                    cost_center: 'true',
                  }
                : { static: 'true' }),
              ...(warehouseId ? { warehouse_id: warehouseId, available_items: 'true' } : {}),
            };
      return client.get(PHYSICAL_COUNT_UTILS_URL, { params });
    },
    takeSnapshot: (id) => client.post(`${base}/${id}/snapshot/`, {}),
    generateAdjustment: (id, payload) =>
      client.post(`${base}/${id}/generate-adjustment/`, payload || {}),
    getHistory: (id) => client.get(`${base}/${id}/get-history/`),
    getModelHistory: (params) => client.get(`${base}/get-model-history/`, { params }),
    getLineHistory: (linePk) => client.get(`${base}/${linePk}/get-line-history/`),
    getLineModelHistory: (params) => client.get(`${base}/get-line-model-history/`, { params }),
  }),
});

export default physicalCountApi;
