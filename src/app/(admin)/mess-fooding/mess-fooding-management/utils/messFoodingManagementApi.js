import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { http, serializeParams } from '@/utils/httpClient';
import { MESS_FOODING_MANAGEMENT_CONFIG } from '../config/module.config';

const BASE = MESS_FOODING_MANAGEMENT_CONFIG.apiBasePath;

const fetchHeaderTotals = async (detail) => {
  const companyId = detail?.pay_period_information?.company;
  const messFoodingId = detail?.mess_fooding_information?.pk ?? detail?.mess_fooding_information?.id;
  const payPeriodId = detail?.pay_period_information?.id;

  if (!companyId || !messFoodingId || !payPeriodId) {
    return detail;
  }

  try {
    const listRes = await http.get(`${BASE}/list/`, {
      params: {
        company_id: companyId,
        mess_fooding_id: messFoodingId,
        pay_period_id: payPeriodId,
        page: 1,
        page_size: 1,
      },
    });
    const rows = Array.isArray(listRes?.results) ? listRes.results : [];
    const targetPk = detail?.pk ?? detail?.id;
    const match =
      rows.find((r) => String(r?.pk ?? r?.id) === String(targetPk)) || rows[0];

    if (!match) return detail;

    return {
      ...detail,
      total_disbursed: match.total_disbursed,
      total_collectable: match.total_collectable,
      total_collected: match.total_collected,
      net_balance: match.net_balance,
      total_credited: match.total_disbursed,
      total_debited: match.total_collectable,
    };
  } catch {
    return detail;
  }
};

export const messFoodingManagementApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) {
      resolvedParams.company_id = params.companyId;
      delete resolvedParams.companyId;
    }
    return http.get('/api/mess-fooding/mess-fooding-util/mess-fooding-header-util/', {
      params: resolvedParams,
    });
  },

  get: ({
    companyId,
    company_id,
    mess_fooding_id,
    pay_period_id,
    status,
    search,
    page = 1,
    page_size,
    pageSize,
    ...rest
  } = {}) => {
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      ...(mess_fooding_id ? { mess_fooding_id } : {}),
      ...(pay_period_id ? { pay_period_id } : {}),
      ...(status && status !== 'all' ? { status } : {}),
      ...(search ? { search } : {}),
      page,
      page_size: page_size || pageSize || 20,
      ...rest,
    };
    return http.get(`${BASE}/list/`, { params });
  },

  getById: async (id, params = {}) => {
    const resolvedParams = { ...params };
    const detail = await http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
    return fetchHeaderTotals(detail);
  },

  getDetail: async (id, params = {}) => {
    const resolvedParams = { ...params };
    const detail = await http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
    return fetchHeaderTotals(detail);
  },

  create: (data) => http.post(`${BASE}/create/`, data),

  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  submit: (id) => http.post(`${BASE}/${id}/submit/`),

  finalize: (id) => http.post(`${BASE}/${id}/finalize/`),

  bulkSubmit: ({ companyId, ids } = {}) =>
    http.post(`${BASE}/bulk-submit/`, { company_id: companyId, ids }),

  bulkFinalize: ({ companyId, ids } = {}) =>
    http.post(`${BASE}/bulk-finalize/`, { company_id: companyId, ids }),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),

  exportPdf: async (paramsOrId = {}) => {
    const params =
      typeof paramsOrId === 'object' && paramsOrId !== null
        ? paramsOrId
        : { mess_fooding_header_id: paramsOrId };
    const url = `${BaseURL}${BASE}/export-pdf/${serializeParams(params)}`;
    const response = await authenticatedFetch(url, { method: 'GET' });
    return downloadBlobResponse(response, 'Mess_Fooding_Adjustment.pdf');
  },
};

export const messFoodingHeaderApi = messFoodingManagementApi;
export default messFoodingManagementApi;
