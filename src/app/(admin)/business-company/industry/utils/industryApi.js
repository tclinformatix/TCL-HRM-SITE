import { http } from '@/utils/httpClient';
import { INDUSTRY_CONFIG } from '../config/module.config';

const BASE = INDUSTRY_CONFIG.apiBasePath;

export const industryApi = {
  getUtils: (params = {}) => http.get(`${BASE}/utils/`, { params }),

  get: (compIdOrParams, page = 1, pageSize = 20, search = '', filters = {}) => {
    let params = {};

    if (typeof compIdOrParams === 'object' && compIdOrParams !== null) {
      const {
        pageSize: ps,
        page_size,
        search: s,
        filters: f = {},
        companyId: _cid,
        company_id: _cid2,
        ...rest
      } = compIdOrParams;

      params = {
        page_size: ps || page_size,
        search: s || undefined,
        ...rest,
        ...(typeof f === 'object' ? f : {}),
      };
    } else {
      params = {
        page,
        page_size: pageSize,
        search: search || undefined,
        ...(typeof filters === 'object' ? filters : {}),
      };
    }

    // Clean undefined/null keys
    Object.keys(params).forEach((key) => {
      if (params[key] === undefined || params[key] === null || params[key] === '') {
        delete params[key];
      }
    });

    return http.get(`${BASE}/fetch-all/`, { params });
  },

  getById: async (id, params = {}) => {
    try {
      return await http.get(`${BASE}/${id}/`, { params });
    } catch (_) {}

    try {
      return await http.get(`${BASE}/${id}/get/`, { params });
    } catch (_) {}

    const listData = await industryApi.get({ page: 1, page_size: 100 });
    const results = listData?.results || (Array.isArray(listData) ? listData : []);
    const item = results.find((r) => String(r.id) === String(id));
    if (item) return item;
    throw new Error(`Industry #${id} not found`);
  },

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),
};

export default industryApi;
