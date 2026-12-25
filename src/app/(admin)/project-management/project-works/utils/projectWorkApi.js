import { createCrudApi, createBulkApi } from '@/core';

export const PROJECT_WORK_BASE_PATH = '/api/project-management/project-works';
export const PROJECT_WORK_UTILS_URL = '/api/project-management/project-works/utils/';

export const projectWorkApi = createCrudApi(PROJECT_WORK_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-project-works/',
  detailPath: '/get-project-work/',
  createPath: '/create-project-work/',
  updatePath: '/update-project-work/',
  deletePath: '/delete-project-work/',
  updateMethod: 'patch',
  historyPath: '/get-project-works-history/',
  modelHistoryPath: '/get-project-works-model-history/',
  utilsUrl: PROJECT_WORK_UTILS_URL,
  defaultPageSize: 10,
  paramKeyMap: {
    projectCode: 'project_code',
    parentWork: 'parent_work',
  },
  custom: ({ base, http }) => ({
    updateStatus: (workId, status) => http.post(`${base}/${workId}/change-status/`, { status }),
  }),
});

export const projectWorkBulkApi = createBulkApi(`${PROJECT_WORK_BASE_PATH}/bulk`);

export default projectWorkApi;
