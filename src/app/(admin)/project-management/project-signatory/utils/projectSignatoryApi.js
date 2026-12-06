import { createCrudApi } from '@/core';

export const PROJECT_SIGNATORY_BASE_PATH =
  '/api/project-management/project-signatory-layers';
export const PROJECT_SIGNATORY_UTILS_URL =
  '/api/project-management/project-signatory-layers/utils/';

export const projectSignatoryApi = createCrudApi(PROJECT_SIGNATORY_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-project-signatory-layers/',
  detailPath: '/get-project-signatory-layer/',
  createPath: '/create-project-signatory-layer/',
  updatePath: '/update-project-signatory-layer/',
  deletePath: '/delete-project-signatory-layer/',
  updateMethod: 'patch',
  historyPath: '/get-project-signatory-layer-history/',
  modelHistoryPath: '/get-project-signatory-layer-model-history/',
  utilsUrl: PROJECT_SIGNATORY_UTILS_URL,
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    get: (paramsOrProject = {}, page = 1, pageSize = 20, search = '') => {
      let projectPk = '';
      let query = {};

      if (typeof paramsOrProject === 'object' && paramsOrProject !== null) {
        const { filters = {}, ...top } = paramsOrProject;
        const merged = { ...filters, ...top };
        projectPk = merged.project_pk || merged.project || merged.projectCode || '';
        query = {
          project_pk: projectPk,
          page: merged.page ?? 1,
          page_size: merged.page_size ?? merged.pageSize ?? 20,
          ...(merged.search ? { search: String(merged.search).trim() } : {}),
        };
      } else {
        projectPk = paramsOrProject || '';
        query = {
          project_pk: projectPk,
          page,
          page_size: pageSize,
          ...(search ? { search: String(search).trim() } : {}),
        };
      }

      if (!projectPk) {
        return Promise.resolve({
          results: [],
          count: 0,
          current_page: 1,
          total_pages: 1,
          next: null,
          previous: null,
        });
      }

      return http.get(`${base}/fetch-project-signatory-layers/`, { params: query });
    },
    addSignatories: (id, signatories) =>
      http.post(`${base}/${id}/add-signatories/`, { signatories }),
    removeSignatories: (id, signatories) =>
      http.post(`${base}/${id}/remove-signatories/`, { signatories }),
  }),
});

export default projectSignatoryApi;
