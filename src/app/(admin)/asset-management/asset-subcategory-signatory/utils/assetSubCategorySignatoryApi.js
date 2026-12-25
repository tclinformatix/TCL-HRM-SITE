import { createCrudApi, normalizeParams } from '@/core';

export const ASSET_SIGNATORY_BASE_PATH =
  '/api/asset-management/asset-sub-category-approval-level';
export const ASSET_SIGNATORY_UTILS_URL =
  '/api/asset-management/utils/asset-sub-category-approval-level/utils/';

export const assetSubCategorySignatoryApi = createCrudApi(ASSET_SIGNATORY_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-approval-level-history/',
  modelHistoryPath: '/get-approval-level-model-history/',
  utilsUrl: ASSET_SIGNATORY_UTILS_URL,
  defaultPageSize: 20,
  paramKeyMap: {
    categoryId: 'category_id',
    subCategoryId: 'sub_category_id',
  },
  custom: ({ base, http }) => ({
    /** Fetches paginated company approvers via MetadataBuilder (`employees=true`). */
    getEmployees: ({ companyId, search = '', page = 1 } = {}) =>
      http.get(ASSET_SIGNATORY_UTILS_URL, {
        params: normalizeParams({
          employees: 'true',
          company_id: companyId,
          employee_search: search,
          employees_page: page,
        }),
      }),

    /** Compatibility alias for legacy callers. */
    getDetail: (id) => http.get(`${base}/${id}/details/`),
    getList: ({ companyId, categoryId, subCategoryId, pageSize = 20, page = 1, search } = {}) =>
      http.get(`${base}/list/`, {
        params: normalizeParams({
          company_id: companyId,
          category_id: categoryId,
          sub_category_id: subCategoryId,
          page_size: pageSize,
          page,
          search,
        }),
      }),
  }),
});

export default assetSubCategorySignatoryApi;
