import { createCrudApi } from '@/core';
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
        page_size: 20,
      },
    });
    const rows = Array.isArray(listRes?.results) ? listRes.results : [];
    const targetPk = detail?.pk ?? detail?.id;
    const match = rows.find((r) => String(r?.pk ?? r?.id) === String(targetPk));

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

const baseApi = createCrudApi(BASE, {
  listPath: '/list/',
  detailPath: '/details/',
  defaultPageSize: 20,
  transformListParams: (params) => {
    const next = { page: 1, ...params };
    if (next.status === 'all') delete next.status;
    return next;
  },
  custom: ({ base, http: client, normalizeParams }) => ({
    getUtils: (params = {}) =>
      client.get('/api/mess-fooding/mess-fooding-util/mess-fooding-header-util/', {
        params: normalizeParams(params),
      }),
    submit: (id) => client.post(`${base}/${id}/submit/`),
    finalize: (id) => client.post(`${base}/${id}/finalize/`),
    bulkSubmit: ({ companyId, ids } = {}) =>
      client.post(`${base}/bulk-submit/`, { company_id: companyId, ids }),
    bulkFinalize: ({ companyId, ids } = {}) =>
      client.post(`${base}/bulk-finalize/`, { company_id: companyId, ids }),
    exportPdf: async (paramsOrId = {}) => {
      const params =
        typeof paramsOrId === 'object' && paramsOrId !== null
          ? paramsOrId
          : { mess_fooding_header_id: paramsOrId };
      const url = `${BaseURL}${base}/export-pdf/${serializeParams(params)}`;
      const response = await authenticatedFetch(url, { method: 'GET' });
      return downloadBlobResponse(response, 'Mess_Fooding_Adjustment.pdf');
    },
    exportSummaryPdf: async (params = {}) => {
      const url = `${BaseURL}${base}/export-summary-pdf/${serializeParams(params)}`;
      const response = await authenticatedFetch(url, { method: 'GET' });
      return downloadBlobResponse(response, 'Mess_Fooding_Summary.pdf');
    },
  }),
});

const fetchDetailWithTotals = async (id, params = {}) => {
  const detail = await baseApi.getById(id, params);
  return fetchHeaderTotals(detail);
};

export const messFoodingManagementApi = {
  ...baseApi,
  getById: fetchDetailWithTotals,
  getDetail: fetchDetailWithTotals,
};

export const messFoodingHeaderApi = messFoodingManagementApi;
export default messFoodingManagementApi;
