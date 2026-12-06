import { createCrudApi, normalizeParams } from '@/core';

export const ASSET_ASSIGNMENT_BASE_PATH = '/api/asset-management/asset-assignment';
export const ASSET_ASSIGNMENT_UTILS_URL =
  '/api/asset-management/utils/asset-assignment/utils/';

export const assetAssignmentApi = createCrudApi(ASSET_ASSIGNMENT_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  updateMethod: 'patch',
  includeDelete: false,
  historyPath: '/get-asset-assignment-history/',
  modelHistoryPath: '/get-asset-assignment-model-history/',
  utilsUrl: ASSET_ASSIGNMENT_UTILS_URL,
  defaultPageSize: 10,
  custom: ({ base, http }) => {
    /** Backend soft-removes assignments via PATCH /{id}/remove/ (sets status=REMOVED, frees asset). */
    const remove = (id) => http.patch(`${base}/${id}/remove/`);
    return {
      delete: remove,
      remove,
      getDetail: (id) => http.get(`${base}/${id}/details/`),
      getList: ({ companyId, pageSize = 10, page = 1, search, filters = {} } = {}) =>
        http.get(`${base}/list/`, {
          params: normalizeParams({
            company_id: companyId,
            page_size: pageSize,
            page,
            search,
            ...filters,
          }),
        }),
    };
  },
});

export default assetAssignmentApi;
