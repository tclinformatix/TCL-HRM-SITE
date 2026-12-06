import { createCrudApi, createBulkApi } from '@/core';

export const ITEM_BASE_PATH = '/api/inventory-management/item';
export const ITEM_UTILS_URL = `${ITEM_BASE_PATH}/utils/`;
export const ITEM_ANALYTICS_BASE_PATH = '/api/inventory-management/item-analytics/analytics';

export const itemApi = createCrudApi(ITEM_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-items/',
  detailPath: '/fetch-item-detail/',
  createPath: '/create-item/',
  updatePath: '/update-item/',
  deletePath: '/delete-item/',
  updateMethod: 'patch',
  historyPath: '/get-item-history/',
  modelHistoryPath: '/get-item-model-history/',
  utilsUrl: ITEM_UTILS_URL,
  defaultPageSize: 20,
  custom: ({ base, http: client }) => ({
    toggleStatus: (id) => client.patch(`${base}/${id}/toggle-status/`),
    bulkActivate: (itemIds) => client.post(`${base}/bulk-activate/`, { item_ids: itemIds }),
    bulkDeactivate: (itemIds) => client.post(`${base}/bulk-deactivate/`, { item_ids: itemIds }),
    clone: (id, data = {}) => client.post(`${base}/${id}/clone-item/`, data),
    listSuppliers: (itemId, params = {}) =>
      client.get(`${base}/${itemId}/suppliers/`, { params }),
    addSupplier: (itemId, data) => client.post(`${base}/${itemId}/add-supplier/`, data),
    updateSupplier: (itemId, data) => client.patch(`${base}/${itemId}/update-supplier/`, data),
    removeSupplier: (itemId, linkId) =>
      client.delete(`${base}/${itemId}/remove-supplier/`, { params: { link_id: linkId } }),
    setPreferredSupplier: (itemId, linkId) =>
      client.post(`${base}/${itemId}/set-preferred-supplier/`, {
        supplier: linkId,
        link_id: linkId,
      }),
    search: (params = {}) => client.get(`${base}/search/`, { params }),
    rateHistory: (sku, params = {}) => client.get(`${base}/${sku}/rate-history/`, { params }),
    getLowStock: (companyId) =>
      client.get(`${ITEM_ANALYTICS_BASE_PATH}/low-stock/`, { params: { company_id: companyId } }),
    getReorderSuggestions: (companyId) =>
      client.get(`${ITEM_ANALYTICS_BASE_PATH}/reorder-suggestions/`, {
        params: { company_id: companyId },
      }),
    getCategorySummary: (companyId) =>
      client.get(`${ITEM_ANALYTICS_BASE_PATH}/category-summary/`, {
        params: { company_id: companyId },
      }),
    getItemTypeDistribution: (companyId) =>
      client.get(`${ITEM_ANALYTICS_BASE_PATH}/item-type-distribution/`, {
        params: { company_id: companyId },
      }),
  }),
});

export const itemBulkApi = createBulkApi(`${ITEM_BASE_PATH}/bulk`);

export default itemApi;
