import { http } from '@/utils/httpClient';
import { SALARY_GRADE_CONFIG } from '../config/module.config';

const BASE = SALARY_GRADE_CONFIG.apiBasePath;

export const salaryGradeApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  get: ({
    companyId,
    company_id,
    pageSize,
    page_size,
    ...rest
  } = {}) => {
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      page_size: pageSize || page_size,
      ...rest,
    };
    return http.get(`${BASE}/fetch-all/`, { params });
  },

  getById: (id, params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
  },

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  clone: (id, payload = {}) => http.post(`${BASE}/${id}/clone/`, payload),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),
};

export default salaryGradeApi;
