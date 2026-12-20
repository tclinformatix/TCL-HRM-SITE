import { erpHttp, normalizeParams } from '@/core';

const BASE = '/api/accounting/subsidiary-entity';
const UTILS_URL = '/api/accounting/accounting-utils/accounting-configuration/subsidiary-entity/utils/';

export const subsidiaryEntityApi = {
  getUtils: (params = {}) =>
    erpHttp.get(UTILS_URL, {
      params: normalizeParams(params),
    }),

  getAll: (companyId = null, pageSize = 20, page = 1, filters = {}) =>
    erpHttp.get(`${BASE}/fetch-entities/`, {
      params: normalizeParams({
        company_id: companyId,
        page_size: pageSize,
        page,
        ...filters,
      }),
    }),

  getEntityTypes: () => erpHttp.get(`${BASE}/entity-types/`),

  create: (data, companyId = null) =>
    erpHttp.post(`${BASE}/create-entity/`, data, {
      params: normalizeParams({ company_id: companyId }),
    }),

  update: (id, data, companyId = null) =>
    erpHttp.put(`${BASE}/${id}/update-entity/`, data, {
      params: normalizeParams({ company_id: companyId }),
    }),

  deactivate: (id, companyId = null) =>
    erpHttp.post(
      `${BASE}/${id}/deactivate-entity/`,
      {},
      { params: normalizeParams({ company_id: companyId }) }
    ),

  getModelHistory: () => erpHttp.get(`${BASE}/model-history/`),
};

export default subsidiaryEntityApi;
