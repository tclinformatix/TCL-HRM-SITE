import { http } from '@/utils/httpClient';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';

const BASE = MY_INVESTMENT_CONFIG.apiBasePath;

/**
 * Normalizes backend response records to satisfy Core UI status contracts.
 * Maps declaration_status to status and status_display.
 */
export const normalizeInvestmentRequestRecord = (item) => {
  if (!item || typeof item !== 'object') return item;
  if (item.declaration_status && !item.status) {
    item.status = item.declaration_status;
  }
  if (!item.status_display) {
    item.status_display = item.declaration_status_display || item.declaration_status || item.status;
  }
  return item;
};

export const employeeInvestmentRequestApi = {
  getUtils: (params = {}) => {
    return http.get(`${BASE}/utils/`, { params });
  },

  get: async ({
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
    const res = await http.get(`${BASE}/fetch/`, { params });
    if (Array.isArray(res?.results)) {
      res.results.forEach(normalizeInvestmentRequestRecord);
    } else if (Array.isArray(res)) {
      res.forEach(normalizeInvestmentRequestRecord);
    }
    return res;
  },

  getById: async (id, params = {}) => {
    const res = await http.get(`${BASE}/${id}/details/`, { params });
    return normalizeInvestmentRequestRecord(res);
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
