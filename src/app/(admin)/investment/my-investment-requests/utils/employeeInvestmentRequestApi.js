import { createCrudApi } from '@/core';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';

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

const baseApi = createCrudApi(MY_INVESTMENT_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  custom: ({ base, http }) => ({
    cancel: (id) => http.patch(`${base}/${id}/cancel/`),
    submit: (id) => http.post(`${base}/${id}/submit/`),
  }),
});

export const employeeInvestmentRequestApi = {
  ...baseApi,
  get: async (...args) => {
    const res = await baseApi.get(...args);
    if (Array.isArray(res?.results)) {
      res.results.forEach(normalizeInvestmentRequestRecord);
    } else if (Array.isArray(res)) {
      res.forEach(normalizeInvestmentRequestRecord);
    }
    return res;
  },
  getById: async (id, params = {}) => {
    const res = await baseApi.getById(id, params);
    return normalizeInvestmentRequestRecord(res);
  },
};

export default employeeInvestmentRequestApi;
