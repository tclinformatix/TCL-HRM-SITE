import { erpHttp, normalizeParams } from '@/core';

const BASE = '/api/accounting';

// =====================================================================
// Cost Centers — backend scopes by ?company= (CompanyModelSnapShot UUID id).
// fetch returns { data: [...] } (unpaginated); create/update return { data }.
// =====================================================================
export const costCenterApi = {
  // ---- Utils (employees / projects / locations for the create/edit modal dropdowns) ----
  getUtils: (companyId) =>
    erpHttp.get('/api/accounting/accounting-utils/accounting-configuration/cost-center/utils/', {
      params: normalizeParams({
        company_id: companyId,
        locations: 'true',
        projects: 'true',
        employees: 'true',
      }),
    }),

  // ---- Cost center master ----
  getAll: (companyId, { type, isActive, search } = {}) =>
    erpHttp.get(`${BASE}/cost-center/fetch/`, {
      params: normalizeParams({
        company: companyId,
        cost_center_type: type,
        is_active: isActive,
        search,
      }),
    }),

  get: (id, companyId) =>
    erpHttp.get(`${BASE}/cost-center/${id}/get/`, {
      params: normalizeParams({ company: companyId }),
    }),

  create: (data, companyId) =>
    erpHttp.post(`${BASE}/cost-center/create/`, data, {
      params: normalizeParams({ company: companyId }),
    }),

  update: (id, data, companyId) =>
    erpHttp.patch(`${BASE}/cost-center/${id}/update/`, data, {
      params: normalizeParams({ company: companyId }),
    }),

  delete: (id, companyId) =>
    erpHttp.delete(`${BASE}/cost-center/${id}/delete/`, {
      params: normalizeParams({ company: companyId }),
    }),

  deactivate: (id, companyId) =>
    erpHttp.post(
      `${BASE}/cost-center/${id}/deactivate/`,
      {},
      { params: normalizeParams({ company: companyId }) }
    ),

  getModelHistory: () => erpHttp.get(`${BASE}/cost-center/model-history/`),

  // ---- Cost center / project types ----
  types: {
    getAll: (companyId) =>
      erpHttp.get(`${BASE}/cost-center-type/fetch/`, {
        params: normalizeParams({ company: companyId }),
      }),

    create: (data, companyId) =>
      erpHttp.post(`${BASE}/cost-center-type/create/`, data, {
        params: normalizeParams({ company: companyId }),
      }),

    update: (id, data, companyId) =>
      erpHttp.patch(`${BASE}/cost-center-type/${id}/update/`, data, {
        params: normalizeParams({ company: companyId }),
      }),

    delete: (id, companyId) =>
      erpHttp.delete(`${BASE}/cost-center-type/${id}/delete/`, {
        params: normalizeParams({ company: companyId }),
      }),
  },
};

export default costCenterApi;
