import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { http, serializeParams } from '@/utils/httpClient';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const BASE = '/api/mess-fooding/mess-fooding-debited';

export const messFoodingBulkApi = createBulkApi(`${BASE}/bulk`, BaseURL);
export const messFoodingDebitedBulkApi = messFoodingBulkApi;

export const messFoodingCollectionApi = {
  bulk: messFoodingBulkApi,
  basePath: BASE,

  getUtils: (params = {}) => {
    const resolved = { ...params };
    if (params.companyId) {
      resolved.company_id = params.companyId;
      delete resolved.companyId;
    }
    return http.get('/api/mess-fooding/mess-fooding-util/mess-fooding-debited-util/', {
      params: resolved,
    });
  },

  get: ({
    companyId,
    company_id,
    location_id,
    mess_fooding_header_id,
    employee_id,
    pay_period_id,
    status,
    start_date,
    end_date,
    search,
    page = 1,
    page_size,
    pageSize,
    ...rest
  } = {}) => {
    const params = {
      ...(companyId || company_id ? { company_id: companyId || company_id } : {}),
      ...(location_id ? { location_id } : {}),
      ...(mess_fooding_header_id ? { mess_fooding_header_id } : {}),
      ...(employee_id ? { employee_id } : {}),
      ...(pay_period_id ? { pay_period_id } : {}),
      ...(status && status !== 'all' ? { status } : {}),
      ...(start_date ? { start_date } : {}),
      ...(end_date ? { end_date } : {}),
      ...(search ? { search } : {}),
      page,
      page_size: page_size || pageSize || 20,
      ...rest,
    };
    return http.get(`${BASE}/list/`, { params });
  },

  getById: (id) => http.get(`${BASE}/${id}/details/`),

  getDetail: (id) => http.get(`${BASE}/${id}/details/`),

  create: (data) => http.post(`${BASE}/create/`, data),

  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id) => http.get(`${BASE}/${id}/history/`),

  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),

  getDisbursementSummary: (params = {}) => http.get(`${BASE}/summary/`, { params }),

  exportExcel: async (params = {}) => {
    const url = `${BaseURL}${BASE}/export-excel/${serializeParams(params)}`;
    const response = await authenticatedFetch(url, { method: 'GET' });
    return downloadBlobResponse(response, 'Mess_Fooding_Collection.xlsx');
  },
};

export const messFoodingDebitedApi = messFoodingCollectionApi;
export default messFoodingCollectionApi;
