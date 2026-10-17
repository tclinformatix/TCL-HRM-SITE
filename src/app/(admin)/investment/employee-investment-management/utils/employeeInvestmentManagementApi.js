import { http } from '@/utils/httpClient';
import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';

const BASE = EMPLOYEE_INVESTMENT_CONFIG.apiBasePath;

/**
 * Normalizes backend response records to satisfy Core UI status contracts.
 * Maps declaration_status to status and status_display.
 */
export const normalizeInvestmentRecord = (item) => {
  if (!item || typeof item !== 'object') return item;
  if (item.declaration_status && !item.status) {
    item.status = item.declaration_status;
  }
  if (!item.status_display) {
    item.status_display = item.declaration_status_display || item.declaration_status || item.status;
  }
  return item;
};

export const employeeInvestmentManagementApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    if (params.employeeId) resolvedParams.employee_id = params.employeeId;
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  get: async ({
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
    const res = await http.get(`${BASE}/fetch/`, { params });
    if (Array.isArray(res?.results)) {
      res.results.forEach(normalizeInvestmentRecord);
    } else if (Array.isArray(res)) {
      res.forEach(normalizeInvestmentRecord);
    }
    return res;
  },

  getById: async (id, params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    const res = await http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
    return normalizeInvestmentRecord(res);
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
