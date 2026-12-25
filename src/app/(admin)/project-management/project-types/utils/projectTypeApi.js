import { createCrudApi, createBulkApi } from '@/core';

export const PROJECT_TYPE_BASE_PATH = '/api/project-management/project-types';
export const PROJECT_TYPE_UTILS_URL =
  '/api/project-management/project-management-utils/project-type/utils/';

export const projectTypeApi = createCrudApi(PROJECT_TYPE_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-project-types/',
  detailPath: '/get-project-type/',
  createPath: '/create-project-type/',
  updatePath: '/update-project-type/',
  deletePath: '/delete-project-type/',
  updateMethod: 'patch',
  historyPath: '/get-project-type-history/',
  modelHistoryPath: '/get-project-type-model-history/',
  utilsUrl: PROJECT_TYPE_UTILS_URL,
  defaultPageSize: 10,
});

export const projectTypeBulkApi = createBulkApi(`${PROJECT_TYPE_BASE_PATH}/bulk`);

export default projectTypeApi;
