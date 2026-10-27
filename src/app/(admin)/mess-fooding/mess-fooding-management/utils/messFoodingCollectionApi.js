import { http } from '@/utils/httpClient';
import BaseURL from '@/components/utils/BaseURL';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const BASE = '/api/mess-fooding/mess-fooding-debited';

export const messFoodingBulkApi = createBulkApi(
  `${BASE}/bulk`,
  BaseURL
);

export const messFoodingCollectionApi = {
  bulk: messFoodingBulkApi,

  getUtils: (params = {}) => {
    return http.get('/api/mess-fooding/mess-fooding-util/mess-fooding-debited-util/', {
      params,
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
    page_size = 20,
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
      page_size,
      ...rest,
    };
    return http.get(`${BASE}/list/`, { params });
  },

  create: (data) => http.post(`${BASE}/create/`, data),

  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  getHistory: (id) => http.get(`${BASE}/${id}/history/`),

  basePath: BASE,

  downloadTemplate: (params = {}) =>
    http.get(`${BASE}/bulk-download-template/`, { params, responseType: 'blob' }),

  bulkDownloadTemplate: (params = {}) =>
    http.get(`${BASE}/bulk-download-template/`, { params, responseType: 'blob' }),

  bulkUpload: (formData) => {
    return http.post(`${BASE}/bulk-upload/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  exportPdf: (params = {}) =>
    http.get(`${BASE}/export-pdf/`, { params, responseType: 'blob' }),
};

export const messFoodingDebitedApi = messFoodingCollectionApi;
export default messFoodingCollectionApi;
