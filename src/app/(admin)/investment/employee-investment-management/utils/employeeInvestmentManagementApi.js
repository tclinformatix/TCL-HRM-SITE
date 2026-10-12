import { http } from '@/utils/httpClient';
import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';

const BASE = EMPLOYEE_INVESTMENT_CONFIG.apiBasePath;

export const employeeInvestmentManagementApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    if (params.employeeId) resolvedParams.employee_id = params.employeeId;
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  get: ({
    companyId,
    company_id,
    employeeId,
    employee_id,
    pageSize,
    page_size,
    ...rest
  } = {}) => {
    const params = {
      company_id: companyId || company_id,
      employee_id: employeeId || employee_id,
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

  getModelHistory: (params = {}) => {
    return http.get(`${BASE}/model-history/`, { params });
  },
};

export default employeeInvestmentManagementApi;
