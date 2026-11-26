import { http, normalizeParams } from '@/utils/httpClient';

const BASE_PATH = '/api/service_attendance/company-holiday';

const fetchList = (params = {}) =>
  http.get(`${BASE_PATH}/fetch-all/`, {
    params: normalizeParams(params),
  });

const fetchDetails = (id, params = {}) =>
  http.get(`${BASE_PATH}/${id}/details/`, { params });

export const companyHolidayApi = {
  basePath: BASE_PATH,

  getUtils: (params = {}) =>
    http.get(`${BASE_PATH}/utils/`, {
      params: normalizeParams(params),
    }),

  get: fetchList,

  list: fetchList,

  getById: fetchDetails,

  details: fetchDetails,

  create: (data) => http.post(`${BASE_PATH}/create/`, data),

  update: (id, data) => http.patch(`${BASE_PATH}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE_PATH}/${id}/delete/`),

  getHistory: (id = null) =>
    http.get(id ? `${BASE_PATH}/${id}/history/` : `${BASE_PATH}/model-history/`),

  getModelHistory: () => http.get(`${BASE_PATH}/model-history/`),
};

export default companyHolidayApi;
