import { createCrudApi, createBulkApi } from '@/core';

export const WORK_TYPE_BASE_PATH = '/api/project-management/work-types';
export const WORK_TYPE_UTILS_URL = '/api/project-management/work-types/utils/';

export const workTypeApi = createCrudApi(WORK_TYPE_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-work-types/',
  detailPath: '/get-work-type/',
  createPath: '/create-work-type/',
  updatePath: '/update-work-type/',
  deletePath: '/delete-work-type/',
  updateMethod: 'patch',
  historyPath: '/get-work-type-history/',
  modelHistoryPath: '/get-work-type-model-history/',
  utilsUrl: WORK_TYPE_UTILS_URL,
  defaultPageSize: 10,
  paramKeyMap: { projectCode: 'project_code' },
  custom: ({ base, http, normalizeParams }) => ({
    getStats: (params = {}) =>
      http.get(`${base}/get-work-type-statistics/`, {
        params: normalizeParams(params),
      }),
  }),
});

export const workTypeBulkApi = createBulkApi(`${WORK_TYPE_BASE_PATH}/bulk`);

export default workTypeApi;
