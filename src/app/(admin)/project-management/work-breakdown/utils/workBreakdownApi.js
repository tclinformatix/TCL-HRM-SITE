import { createCrudApi, createBulkApi } from '@/core';

export const WORK_BREAKDOWN_BASE_PATH = '/api/project-management/work-breakdowns';
export const WORK_BREAKDOWN_UTILS_URL = '/api/project-management/work-breakdowns/utils/';

export const workBreakdownApi = createCrudApi(WORK_BREAKDOWN_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-work-breakdowns/',
  detailPath: '/get-work-breakdown/',
  createPath: '/create-work-breakdown/',
  updatePath: '/update-work-breakdown/',
  deletePath: '/delete-work-breakdown/',
  updateMethod: 'patch',
  historyPath: '/get-work-breakdown-history/',
  modelHistoryPath: '/get-work-breakdown-model-history/',
  utilsUrl: WORK_BREAKDOWN_UTILS_URL,
  defaultPageSize: 10,
  paramKeyMap: {
    workTypeId: 'work_type_id',
    projectCode: 'project_code',
  },
  custom: ({ base, http, normalizeParams }) => ({
    getStats: (params = {}) =>
      http.get(`${base}/get-work-breakdown-statistics/`, {
        params: normalizeParams(params),
      }),
  }),
});

export const workBreakdownBulkApi = createBulkApi(`${WORK_BREAKDOWN_BASE_PATH}/bulk`);

export default workBreakdownApi;
