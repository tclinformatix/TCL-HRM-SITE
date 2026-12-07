import { erpHttp, normalizeParams } from '@/core';

export const SALES_CONFIG_BASE_PATH = '/api/sales/sales-config';

export const salesConfigApi = {
  basePath: SALES_CONFIG_BASE_PATH,
  fetch: (company) =>
    erpHttp.get(`${SALES_CONFIG_BASE_PATH}/fetch/`, {
      params: normalizeParams({ company }),
    }),
  lookups: (company) =>
    erpHttp.get(`${SALES_CONFIG_BASE_PATH}/lookups/`, {
      params: normalizeParams({ company }),
    }),
  save: (payload) => erpHttp.post(`${SALES_CONFIG_BASE_PATH}/save/`, payload),
  modelHistory: () =>
    erpHttp.get(`${SALES_CONFIG_BASE_PATH}/get-model-history/`),
};

export default salesConfigApi;
