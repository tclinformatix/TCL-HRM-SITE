import { createCrudApi, normalizeParams } from '@/core';

export const ASSET_BASE_PATH = '/api/asset-management/asset';
export const ASSET_UTILS_URL = '/api/asset-management/utils/asset/utils/';

export const assetApi = createCrudApi(ASSET_BASE_PATH, {
  service: 'erp',
  detailPath: '/detail/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'put',
  historyPath: '/get-asset-history/',
  modelHistoryPath: '/get-asset-model-history/',
  utilsUrl: ASSET_UTILS_URL,
  defaultPageSize: 10,
  custom: ({ base, http }) => ({
    /**
     * Asset list endpoint embeds company_id in the URL path:
     * `GET /api/asset-management/asset/{companyId}/list/`
     * Supports both standard object params (`useCrudList`) and legacy positional calls.
     */
    get: (companyIdOrParams = {}, pageSize = 10, page = 1, filters = {}) => {
      let companyId;
      let rawParams;

      if (typeof companyIdOrParams === 'object' && companyIdOrParams !== null) {
        const {
          company_id,
          companyId: cid,
          company,
          filters: nestedFilters,
          ...rest
        } = companyIdOrParams;
        companyId = company_id ?? cid ?? company;
        rawParams = {
          ...(nestedFilters && typeof nestedFilters === 'object' ? nestedFilters : {}),
          ...rest,
        };
      } else {
        companyId = companyIdOrParams;
        rawParams = {
          page_size: pageSize,
          page,
          ...(filters && typeof filters === 'object' ? filters : {}),
        };
      }

      if (rawParams.status === 'ALL') {
        delete rawParams.status;
      }

      return http.get(`${base}/${companyId}/list/`, {
        params: normalizeParams(rawParams),
      });
    },

    changeStatus: (id, status) =>
      http.patch(`${base}/${id}/change-status/`, { status }),

    /**
     * Fetches paginated sub-categories for a category with full field requirement metadata
     * (`inherited_field_requirements` + `asset_sub_category_field_requirements`).
     */
    getSubCategoriesWithRequirements: (companyId, categoryId) =>
      http.get(ASSET_UTILS_URL, {
        params: normalizeParams({
          company_id: companyId,
          category_id: categoryId,
          asset_sub_categories: 'true',
          page_size: 100,
        }),
      }),
  }),
});

export default assetApi;
