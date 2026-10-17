import { http } from '@/utils/httpClient';
import { MESS_FOODING_CONFIG } from '../config/module.config';

const BASE = MESS_FOODING_CONFIG.apiBasePath;

export const messFoodingApi = {
  getUtils: (params = {}) => {
    let resolvedParams = {};
    if (typeof params === 'string' || typeof params === 'number') {
      resolvedParams = { company_id: String(params), location: 'true' };
    } else if (params && typeof params === 'object') {
      resolvedParams = { ...params };
      if (params.companyId && !params.company_id) {
        resolvedParams.company_id = params.companyId;
      }
      if (params.company && !resolvedParams.company_id) {
        resolvedParams.company_id = params.company;
      }
    }
    return http.get('/api/mess-fooding/mess-fooding-util/util/', { params: resolvedParams });
  },

  get: ({
    companyId,
    company_id,
    location_id,
    pageSize,
    page_size,
    search,
    page = 1,
    ...rest
  } = {}) => {
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      ...(location_id ? { location_id } : {}),
      ...(search ? { search } : {}),
      page,
      page_size: pageSize || page_size || 20,
      ...rest,
    };
    return http.get(`${BASE}/list/`, { params });
  },

  getById: (id, params = {}) => {
    const resolvedParams = { ...params };
    return http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
  },
  getDetail: (id, params = {}) => {
    const resolvedParams = { ...params };
    return http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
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

export default messFoodingApi;