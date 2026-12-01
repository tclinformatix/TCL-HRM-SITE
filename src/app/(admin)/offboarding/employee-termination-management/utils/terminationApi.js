import { http, normalizeParams } from '@/utils/httpClient';
import { TERMINATION_CONFIG } from '../config/module.config';

const BASE = TERMINATION_CONFIG.apiBasePath;

export const terminationApi = {
  getUtils: (params = {}) => {
    const resolvedParams = normalizeParams(params);
    // Guarantee that termination_policy=true is sent when notice_period_type is requested
    if (resolvedParams.notice_period_type && !resolvedParams.termination_policy) {
      resolvedParams.termination_policy = 'true';
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  get: (params = {}) => {
    const resolvedParams = normalizeParams(params);
    const policy = resolvedParams.termination_policy || resolvedParams.notice_period_type;
    if (policy) {
      resolvedParams.notice_period_type = policy;
    }
    return http.get(`${BASE}/fetch/`, { params: resolvedParams });
  },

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

export default terminationApi;
