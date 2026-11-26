import { http, normalizeParams } from '@/utils/httpClient';

const BASE_PATH = '/api/service_attendance/overtime-record';

const normalizeDetailRecord = (data) => {
  if (!data || typeof data !== 'object') return data;
  const resolvedCanEdit =
    data.can_edit !== undefined
      ? Boolean(data.can_edit)
      : data.can_update !== undefined
        ? Boolean(data.can_update)
        : data.status !== 'PAID';
  const resolvedCanDelete =
    data.can_delete !== undefined ? Boolean(data.can_delete) : data.status === 'PENDING';
  return {
    ...data,
    can_edit: resolvedCanEdit,
    can_delete: resolvedCanDelete,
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
