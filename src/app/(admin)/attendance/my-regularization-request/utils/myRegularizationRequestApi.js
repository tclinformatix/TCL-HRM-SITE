import { http } from '@/utils/httpClient';

const BASE_PATH = '/api/service_attendance/my-regularization-request';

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

const normalizeChoiceMap = (data) => {
  if (!data || typeof data !== 'object') return data;
  const out = { ...data };
  if (out.attendance_choices && !Array.isArray(out.attendance_choices)) {
    out.attendance_choices = Object.entries(out.attendance_choices).map(([val, name]) => ({
      value: val,
      label: name,
    }));
  }
  if (out.status && !Array.isArray(out.status)) {
    out.status = Object.entries(out.status).map(([val, name]) => ({
      value: val,
      label: name,
    }));
  }
  return out;
};

const normalizeDetailRecord = (data) => {
  if (!data || typeof data !== 'object') return data;
  return {
    ...data,
    status: data.status ?? data.regularization_details?.status,
  };
};

export const myRegularizationRequestApi = {
  basePath: BASE_PATH,

  getUtils: async (params = {}) => {
    const data = await http.get(`${BASE_PATH}/utils/`, {
      params: normalizeParams(params),
    });
    return normalizeChoiceMap(data);
  },

  get: (params = {}) =>
    http.get(`${BASE_PATH}/fetch-all/`, {
      params: normalizeParams(params),
    }),

  getById: async (id, params = {}) => {
    const data = await http.get(`${BASE_PATH}/${id}/details/`, { params });
    return normalizeDetailRecord(data);
  },

  getDetail: async (id, params = {}) => {
    const data = await http.get(`${BASE_PATH}/${id}/details/`, { params });
    return normalizeDetailRecord(data);
  },

  create: (data) => http.post(`${BASE_PATH}/create/`, data),

  update: (id, data) => http.patch(`${BASE_PATH}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE_PATH}/${id}/delete/`),

  submit: (id) => http.patch(`${BASE_PATH}/${id}/submit/`),

  getHistory: (id = null) =>
    http.get(id ? `${BASE_PATH}/${id}/history/` : `${BASE_PATH}/model-history/`),

  getModelHistory: () => http.get(`${BASE_PATH}/model-history/`),

  fetchAttendance: (companyId, date) => {
    if (!companyId || !date) {
      return Promise.reject(
        new Error('company_id and date are required to fetch attendance record')
      );
    }
    return http.get(`${BASE_PATH}/fetch-attendance/`, {
      params: { company_id: companyId, date },
    });
  },
};

export default myRegularizationRequestApi;
