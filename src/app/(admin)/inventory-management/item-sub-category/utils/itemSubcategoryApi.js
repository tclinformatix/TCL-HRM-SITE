import { createCrudApi, createBulkApi } from '@/core';

export const ITEM_SUBCATEGORY_BASE_PATH = '/api/inventory-management/item-subcategory';
export const ITEM_SUBCATEGORY_UTILS_URL = `${ITEM_SUBCATEGORY_BASE_PATH}/utils/`;

export const itemSubcategoryApi = createCrudApi(ITEM_SUBCATEGORY_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-subcategories/',
  detailPath: '/details/',
  createPath: '/create-subcategory/',
  updatePath: '/update-subcategory/',
  deletePath: '/delete-subcategory/',
  updateMethod: 'patch',
  historyPath: '/get-item-subcategory-history/',
  modelHistoryPath: '/get-item-subcategory-model-history/',
  utilsUrl: ITEM_SUBCATEGORY_UTILS_URL,
  defaultPageSize: 20,
  custom: ({ base, http: client }) => ({
    getItems: (companyId, subcategoryId) =>
      client.get(`${base}/fetch-items/`, {
        params: { company_id: companyId, sub_category_id: subcategoryId },
      }),
  }),
});

export const itemSubcategoryBulkApi = createBulkApi(`${ITEM_SUBCATEGORY_BASE_PATH}/bulk`);

export default itemSubcategoryApi;
