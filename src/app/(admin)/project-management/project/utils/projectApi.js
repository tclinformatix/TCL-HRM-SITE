import { createCrudApi, createBulkApi } from '@/core';

export const PROJECT_BASE_PATH = '/api/project-management/projects';
export const PROJECT_UTILS_URL =
  '/api/project-management/project-management-utils/project/utils/';
export const PROJECT_EMPLOYEES_URL =
  '/api/project-management/project-management-utils/project/employees/';

export const projectApi = createCrudApi(PROJECT_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-projects/',
  detailPath: '/get-project/',
  createPath: '/create-project/',
  updatePath: '/update-project/',
  deletePath: '/delete-project/',
  updateMethod: 'patch',
  historyPath: '/get-project-history/',
  modelHistoryPath: '/get-project-model-history/',
  utilsUrl: PROJECT_UTILS_URL,
  defaultPageSize: 20,
  paramKeyMap: {
    projectType: 'project_type',
    location_id: 'location',
    manager_id: 'manager',
  },
  custom: ({ base, http, normalizeParams }) => ({
    getStatistics: (projectCode) => http.get(`${base}/${projectCode}/get-project-statistics/`),
    searchEmployees: (companyId, search = '') =>
      http.get(PROJECT_EMPLOYEES_URL, {
        params: normalizeParams({ company_id: companyId, search }),
      }),
  }),
});

export const projectBulkApi = createBulkApi(`${PROJECT_BASE_PATH}/bulk`);

// Multi-sheet master workbook (Works + BOQ Headers + BOQ Items + Budget Items),
// scoped to a single project via templateParams `{ project_code }`.
export const projectMasterBulkApi = createBulkApi(`${PROJECT_BASE_PATH}/master-bulk`);

export default projectApi;
