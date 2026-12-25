import { createCrudApi } from '@/core'
import { PLANNING_PATH } from '../../_shared/planningApi'

export const PLANNING_PROJECTS_BASE_PATH = `${PLANNING_PATH}/projects`

const baseApi = createCrudApi(PLANNING_PROJECTS_BASE_PATH, {
  service: 'erp',
  companyParamKey: 'company_id',
  defaultPageSize: 20,
  listPath: '/fetch-projects/',
  utilsUrl: `${PLANNING_PATH}/utility/utils/`,
  includeDelete: false,
  includeHistory: false,
  custom: ({ base, http, normalizeParams }) => ({
    getProjectUtils: (projectCode) =>
      http.get(`${base}/utils/`, {
        params: normalizeParams({ project: projectCode }),
      }),
  }),
})

export const projectsApi = {
  ...baseApi,
  list: (companyId, { page, page_size, search } = {}) =>
    baseApi.get({ company_id: companyId, page, page_size, search }),
}

export default projectsApi
