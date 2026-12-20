import { erpHttp, http } from '@/core';
import { PAYROLL_COMPONENT_MAP_BASE_PATH } from '../config/module.config';

const COMPONENT_BASE = PAYROLL_COMPONENT_MAP_BASE_PATH;

export const payrollComponentMapApi = {
  basePath: COMPONENT_BASE,

  getMappings: (companyId, kind = '') => {
    const params = { company_id: companyId };
    if (kind) params.component_kind = kind;
    return erpHttp.get(`${COMPONENT_BASE}/fetch-mappings/`, { params });
  },

  fetchMappings: (companyId, kind = '') =>
    payrollComponentMapApi.getMappings(companyId, kind),

  bulkSet: (companyId, mappings) =>
    erpHttp.post(`${COMPONENT_BASE}/bulk-set-mappings/`, {
      company: companyId,
      mappings,
    }),

  bulkSetMappings: (payload) =>
    erpHttp.post(`${COMPONENT_BASE}/bulk-set-mappings/`, payload),

  deactivate: (id) =>
    erpHttp.post(`${COMPONENT_BASE}/${id}/deactivate-mapping/`, {}),

  deactivateMapping: (id) => payrollComponentMapApi.deactivate(id),

  getModelHistory: () =>
    erpHttp.get(`${COMPONENT_BASE}/get-mapping-model-history/`),
};

export const hrmComponentCatalogueApi = {
  getAllowanceTypes: (hrmCompanyId) => {
    if (!hrmCompanyId) return Promise.resolve([]);
    return http.get('/api/service_payroll/allowance-types/fetch-all/', {
      params: { company_id: hrmCompanyId, is_active: 'true', page_size: 200 },
    });
  },

  getDeductionTypes: (hrmCompanyId) => {
    if (!hrmCompanyId) return Promise.resolve([]);
    return http.get('/api/service_payroll/deduction-types/fetch-all/', {
      params: { company_id: hrmCompanyId, is_active: 'true', page_size: 200 },
    });
  },
};

export const payrollMapApi = {
  ...payrollComponentMapApi,
  fetchAllowanceTypes: hrmComponentCatalogueApi.getAllowanceTypes,
  fetchDeductionTypes: hrmComponentCatalogueApi.getDeductionTypes,
};

export default payrollMapApi;
