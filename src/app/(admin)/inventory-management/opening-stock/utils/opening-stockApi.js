import { createCrudApi } from '@/core';

export const OPENING_STOCK_BASE_PATH = '/api/inventory-management/opening/opening-stock';
export const OPENING_STOCK_UTILS_URL = `${OPENING_STOCK_BASE_PATH}/utils/`;

export const openingStockApi = createCrudApi(OPENING_STOCK_BASE_PATH, {
  service: 'erp',
  utilsUrl: OPENING_STOCK_UTILS_URL,
  updateMethod: 'patch',
  custom: ({ base, http: client }) => ({
    updateHeader: (id, data) => client.patch(`${base}/${id}/update/`, data),
    deleteStock: (id) => client.delete(`${base}/${id}/delete/`),
    getLines: (id, paramsOrSize = {}, page = 1, search = '') => {
      const params =
        paramsOrSize && typeof paramsOrSize === 'object'
          ? paramsOrSize
          : {
              page_size: paramsOrSize,
              page,
              ...(search ? { search } : {}),
            };
      return client.get(`${base}/${id}/fetch-lines/`, { params });
    },
    addLine: (id, data) => client.post(`${base}/${id}/lines/add/`, data),
    updateLine: (id, lineId, data) => client.patch(`${base}/${id}/lines/${lineId}/update/`, data),
    deleteLine: (id, lineId) => client.delete(`${base}/${id}/lines/${lineId}/delete/`),
    submit: (id) => client.post(`${base}/${id}/submit-approval/`, {}),
    submitApproval: (id) => client.post(`${base}/${id}/submit-approval/`, {}),
    reject: (id, reasonOrPayload) =>
      client.post(
        `${base}/${id}/reject/`,
        typeof reasonOrPayload === 'string'
          ? { rejection_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    reverse: (id, reasonOrPayload) =>
      client.post(
        `${base}/${id}/reverse/`,
        typeof reasonOrPayload === 'string'
          ? { reversal_reason: reasonOrPayload }
          : reasonOrPayload
      ),
    getHistory: (id) => client.get(`${base}/${id}/get-history/`),
    getModelHistory: (params) => client.get(`${base}/get-model-history/`, { params }),
    getLineHistory: (lineId) => client.get(`${base}/${lineId}/get-line-history/`),
    getLineModelHistory: (params) => client.get(`${base}/get-line-model-history/`, { params }),
  }),
});

export default openingStockApi;
