import { http } from '@/utils/httpClient';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';

const BASE = MY_INVESTMENT_CONFIG.apiBasePath;

export const employeeInvestmentRequestApi = {
  getUtils: (params = {}) => {
    return http.get(`${BASE}/utils/`, { params });
  },

  get: ({
    status,
    investment_type,
    fiscal_year,
    pageSize,
    page_size,
    ...rest
  } = {}) => {
    const params = {
      status,
      investment_type,
      fiscal_year,
      page_size: pageSize || page_size,
      ...rest,
    };
    return http.get(`${BASE}/fetch/`, { params });
  },

  getById: (id, params = {}) => {
    return http.get(`${BASE}/${id}/details/`, { params });
  },

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  cancel: (id) => http.patch(`${BASE}/${id}/cancel/`),

  submit: (id) => http.post(`${BASE}/${id}/submit/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },
};

export default employeeInvestmentRequestApi;
