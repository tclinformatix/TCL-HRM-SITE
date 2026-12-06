import { createCrudApi, createBulkApi } from '@/core';

export const ITEM_CATEGORY_BASE_PATH = '/api/inventory-management/item-category';
export const ITEM_CATEGORY_UTILS_URL = `${ITEM_CATEGORY_BASE_PATH}/utils/`;

export const itemCategoryApi = createCrudApi(ITEM_CATEGORY_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-categories/',
  detailPath: '/details/',
  createPath: '/create-category/',
  updatePath: '/update-category/',
  deletePath: '/delete-category/',
  updateMethod: 'patch',
  historyPath: '/get-item-category-history/',
  modelHistoryPath: '/get-item-category-model-history/',
  utilsUrl: ITEM_CATEGORY_UTILS_URL,
  defaultPageSize: 20,
  custom: ({ base, http: client }) => ({
    toggleStatus: (id) => client.patch(`${base}/${id}/toggle-status/`),
    getSubCategories: (companyId, categoryId) =>
      client.get(`${base}/fetch-sub-categories/`, {
        params: { company_id: companyId, category_id: categoryId },
      }),
    getItems: (companyId, categoryId) =>
      client.get(`${base}/fetch-items/`, {
        params: { company_id: companyId, category_id: categoryId },
      }),
  }),
});

export const itemCategoryBulkApi = createBulkApi(`${ITEM_CATEGORY_BASE_PATH}/bulk`);

export default itemCategoryApi;
