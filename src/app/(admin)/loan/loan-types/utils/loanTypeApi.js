import { http, normalizeParams } from '@/utils/httpClient';
import { LOAN_TYPES_CONFIG } from '../config/module.config';

const BASE = LOAN_TYPES_CONFIG.apiBasePath;

const KEY_MAP = {
  company: 'company_id',
};

export const loanTypeApi = {
  getUtils: (params = {}) =>
    http.get(`${BASE}/utils/`, { params: normalizeParams(params, { keyMap: KEY_MAP }) }),

  get: ({ filters = {}, ...params } = {}) =>
    http.get(`${BASE}/fetch-all/`, {
      params: normalizeParams({ ...filters, ...params }, { keyMap: KEY_MAP }),
    }),

  getById: (id, params = {}) =>
    http.get(`${BASE}/${id}/details/`, {
      params: normalizeParams(params, { keyMap: KEY_MAP }),
    }),

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id = null) =>
    http.get(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),

  getModelHistory: (params = {}) =>
    http.get(`${BASE}/model-history/`, { params: normalizeParams(params, { keyMap: KEY_MAP }) }),
};

export default loanTypeApi;
