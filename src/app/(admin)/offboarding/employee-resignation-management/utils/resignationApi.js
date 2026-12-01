import { http, normalizeParams } from '@/utils/httpClient';
import { RESIGNATION_CONFIG } from '../config/module.config';

const BASE = RESIGNATION_CONFIG.apiBasePath;

export const resignationApi = {
  getUtils: (params = {}) =>
    http.get(`${BASE}/utils/`, { params: normalizeParams(params) }),

  get: (params = {}) =>
    http.get(`${BASE}/fetch/`, { params: normalizeParams(params) }),

  getById: (id, params = {}) =>
    http.get(`${BASE}/${id}/details/`, { params: normalizeParams(params) }),

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  cancel: (id) => http.patch(`${BASE}/${id}/cancel/`),

  submit: (id) => http.post(`${BASE}/${id}/submit/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: () => http.get(`${BASE}/model-history/`),
};

export default resignationApi;
