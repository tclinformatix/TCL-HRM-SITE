import { createCrudApi, normalizeParams } from '@/core';

export const ASSET_CATEGORY_BASE_PATH = '/api/asset-management/category';
export const ASSET_CATEGORY_UTILS_URL = '/api/asset-management/utils/category/utils/';

export const assetCategoryApi = createCrudApi(ASSET_CATEGORY_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/detail/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'put',
  historyPath: '/get-asset-category-history/',
  modelHistoryPath: '/get-asset-category-model-history/',
  utilsUrl: ASSET_CATEGORY_UTILS_URL,
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    setFieldRequirement: (categoryId, data) =>
      http.post(`${base}/${categoryId}/field-requirement/set/`, data),

    updateFieldRequirement: (categoryId, fieldRequirementId, data) =>
      http.patch(`${base}/${categoryId}/field-requirement/${fieldRequirementId}/update/`, data),

    deleteFieldRequirement: (categoryId, fieldRequirementId) =>
      http.delete(`${base}/${categoryId}/field-requirement/${fieldRequirementId}/delete/`),

    getFieldRequirementHistory: (categoryId, fieldRequirementId) =>
      http.get(
        `${base}/${categoryId}/field-requirement/${fieldRequirementId}/get-asset-field-requirement-history/`
      ),

    getFieldRequirements: (categoryId) =>
      http.get(`${base}/${categoryId}/field-requirements/`),

    getAssetFields: (categoryId) =>
      http.get(`${base}/${categoryId}/asset-fields/`),

    getSubCategoriesByCategory: (companyId, categoryId, { pageSize = 20, page = 1, filters = {} } = {}) =>
      http.get(`${base}/${categoryId}/list-sub-categories/`, {
        params: normalizeParams({
          company_id: companyId,
          page_size: pageSize,
          page,
          ...filters,
        }),
      }),

    getAssetsByCategory: (companyId, categoryId, { pageSize = 20, page = 1, filters = {} } = {}) =>
      http.get(`${base}/${categoryId}/list-asset/`, {
        params: normalizeParams({
          company_id: companyId,
          page_size: pageSize,
          page,
          ...filters,
        }),
      }),
  }),
});

export default assetCategoryApi;
