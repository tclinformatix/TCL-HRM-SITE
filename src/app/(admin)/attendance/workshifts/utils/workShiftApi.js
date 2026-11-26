import { http, normalizeParams } from '@/utils/httpClient';
import { WORKSHIFTS_CONFIG } from '../config/module.config';

const BASE = WORKSHIFTS_CONFIG.apiBasePath;

/**
 * Standardized Work Shift API Client powered by authenticated httpClient.
 */
export const workShiftApi = {
  basePath: BASE,

  getUtils: (params = {}) => http.get(`${BASE}/utils/`, { params: normalizeParams(params) }),

  get: (params = {}) => http.get(`${BASE}/fetch-all/`, { params: normalizeParams(params) }),

  getById: (id, options = {}) => http.get(`${BASE}/${id}/details/`, options),

  create: (data) => http.post(`${BASE}/create/`, data),

  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id = null) =>
    http.get(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),

  getModelHistory: () => http.get(`${BASE}/model-history/`),

  fetchEmployees: ({ workShiftId, id, page = 1, page_size, pageSize, ...rest } = {}) =>
    http.get(`${BASE}/${workShiftId ?? id}/fetch-workshift-employees/`, {
      params: normalizeParams({ page, page_size: page_size ?? pageSize ?? 10, ...rest }),
    }),
};

export default workShiftApi;
