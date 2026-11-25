import { http } from '@/utils/httpClient';

const BASE_PATH = '/api/service_attendance/overtime-record';

const normalizeParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      const apiKey =
        key === 'companyId' ? 'company_id' : key === 'pageSize' ? 'page_size' : key;
      out[apiKey] = val;
    }
  });
  return out;
};

const normalizeDetailRecord = (data) => {
  if (!data || typeof data !== 'object') return data;
  return {
    ...data,
    ...(data.can_update !== undefined && data.can_edit === undefined
      ? { can_edit: Boolean(data.can_update) }
      : {}),
  };
};

const fetchList = (params = {}) =>
  http.get(`${BASE_PATH}/fetch-all/`, {
    params: normalizeParams(params),
  });

export const overtimeRecordApi = {
  basePath: BASE_PATH,

  getUtils: (params = {}) =>
    http.get(`${BASE_PATH}/utils/`, {
      params: normalizeParams(params),
    }),

  get: fetchList,

  list: fetchList,

  getById: async (id, params = {}) => {
    const data = await http.get(`${BASE_PATH}/${id}/detail/`, { params });
    return normalizeDetailRecord(data);
  },

  create: (data) => http.post(`${BASE_PATH}/create/`, data),

  update: (id, data) => http.patch(`${BASE_PATH}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE_PATH}/${id}/delete/`),

  getHistory: (id = null) =>
    http.get(id ? `${BASE_PATH}/${id}/history/` : `${BASE_PATH}/model-history/`),

  getModelHistory: () => http.get(`${BASE_PATH}/model-history/`),

  approveReject: (id, status, remarks = '') =>
    http.patch(`${BASE_PATH}/${id}/approve/`, { status, remarks }),
};

export default overtimeRecordApi;
