import { http } from '@/utils/httpClient';
import { TERMINATION_CONFIG } from '../config/module.config';

const BASE = TERMINATION_CONFIG.apiBasePath;

export const terminationApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    if (params.employeeId) resolvedParams.employee_id = params.employeeId;
    // Guarantee that termination_policy=true is sent when notice_period_type or termination_policy is requested
    if ((params.notice_period_type || params.termination_policy) && !params.termination_policy) {
      resolvedParams.termination_policy = 'true';
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  get: ({
    companyId,
    company_id,
    employeeId,
    employee_id,
    pageSize,
    page_size,
    termination_policy,
    notice_period_type,
    ...rest
  } = {}) => {
    const policy = termination_policy || notice_period_type;
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      ...(employeeId || employee_id ? { employee_id: employeeId || employee_id } : {}),
      ...(policy ? { termination_policy: policy, notice_period_type: policy } : {}),
      page_size: pageSize || page_size,
      ...rest,
    };
    return http.get(`${BASE}/fetch/`, { params });
  },

  getById: (id, params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
  },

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
