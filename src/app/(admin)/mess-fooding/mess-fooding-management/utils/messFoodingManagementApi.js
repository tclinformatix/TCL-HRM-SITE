import { http } from '@/utils/httpClient';
import { MESS_FOODING_MANAGEMENT_CONFIG } from '../config/module.config';

const BASE = MESS_FOODING_MANAGEMENT_CONFIG.apiBasePath;

export const messFoodingManagementApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) {
      resolvedParams.company_id = params.companyId;
      delete resolvedParams.companyId;
    }
    return http.get('/api/mess-fooding/mess-fooding-util/mess-fooding-header-util/', {
      params: resolvedParams,
    });
  },

  get: ({
    companyId,
    company_id,
    mess_fooding_id,
    pay_period_id,
    status,
    search,
    page = 1,
    page_size,
    pageSize,
    ...rest
  } = {}) => {
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      ...(mess_fooding_id ? { mess_fooding_id } : {}),
      ...(pay_period_id ? { pay_period_id } : {}),
      ...(status && status !== 'all' ? { status } : {}),
      ...(search ? { search } : {}),
      page,
      page_size: page_size || pageSize || 20,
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

  create: (data) => http.post(`${BASE}/create/`, data),

  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  submit: (id) => http.post(`${BASE}/${id}/submit/`),

  finalize: (id) => http.post(`${BASE}/${id}/finalize/`),

  bulkSubmit: ({ companyId, ids } = {}) =>
    http.post(`${BASE}/bulk-submit/`, { company_id: companyId, ids }),

  bulkFinalize: ({ companyId, ids } = {}) =>
    http.post(`${BASE}/bulk-finalize/`, { company_id: companyId, ids }),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),

  exportPdf: (paramsOrId = {}) => {
    const params =
      typeof paramsOrId === 'object' && paramsOrId !== null
        ? paramsOrId
        : { mess_fooding_header_id: paramsOrId };
    return http.get(`${BASE}/export-pdf/`, {
      params,
      responseType: 'blob',
    });
  },
};

export const messFoodingHeaderApi = messFoodingManagementApi;
export default messFoodingManagementApi;
