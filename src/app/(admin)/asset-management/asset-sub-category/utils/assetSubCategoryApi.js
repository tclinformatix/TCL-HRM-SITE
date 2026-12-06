import { createCrudApi, normalizeParams } from '@/core';

export const ASSET_SUB_CATEGORY_BASE_PATH = '/api/asset-management/sub-category';
export const ASSET_SUB_CATEGORY_UTILS_URL = '/api/asset-management/utils/sub-category/utils/';

export const assetSubCategoryApi = createCrudApi(ASSET_SUB_CATEGORY_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/detail/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'put',
  historyPath: '/get-asset-sub-category-history/',
  modelHistoryPath: '/get-asset-sub-category-model-history/',
  utilsUrl: ASSET_SUB_CATEGORY_UTILS_URL,
  defaultPageSize: 20,
  paramKeyMap: {
    categoryId: 'category_id',
  },
  custom: ({ base, http }) => ({
    getByCategory: (companyId, categoryId) =>
      http.get(`${base}/list/`, {
        params: normalizeParams({ company_id: companyId, category_id: categoryId }),
      }),

    setFieldRequirement: (subCategoryId, data) =>
      http.post(`${base}/${subCategoryId}/field-requirement/set/`, data),

    updateFieldRequirement: (subCategoryId, fieldRequirementId, data) =>
      http.patch(
        `${base}/${subCategoryId}/field-requirement/${fieldRequirementId}/update/`,
        data
      ),

    deleteFieldRequirement: (subCategoryId, fieldRequirementId) =>
      http.delete(
        `${base}/${subCategoryId}/field-requirement/${fieldRequirementId}/delete/`
      ),

    getFieldRequirementHistory: (requirementId) =>
      http.get(`${base}/${requirementId}/get-asset-field-requirement-history/`),

    getAssetsBySubCategory: (
      companyId,
      subCategoryId,
      { pageSize = 20, page = 1, filters = {} } = {}
    ) =>
      http.get(`${base}/${subCategoryId}/list-asset/`, {
        params: normalizeParams({
          company_id: companyId,
          page_size: pageSize,
          page,
          ...filters,
        }),
      }),
  }),
});

export default assetSubCategoryApi;
