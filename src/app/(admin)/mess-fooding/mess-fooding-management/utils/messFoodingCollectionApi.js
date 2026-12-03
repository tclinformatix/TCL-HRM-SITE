import { createCrudApi } from '@/core';
import BaseURL from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { serializeParams } from '@/utils/httpClient';
import { createBulkApi } from '@/components/bulk/bulkUploadApi';

const BASE = '/api/mess-fooding/mess-fooding-debited';

export const messFoodingBulkApi = createBulkApi(`${BASE}/bulk`, BaseURL);
export const messFoodingDebitedBulkApi = messFoodingBulkApi;

const baseApi = createCrudApi(BASE, {
  listPath: '/list/',
  detailPath: '/details/',
  defaultPageSize: 20,
  transformListParams: (params) => {
    const next = { page: 1, ...params };
    if (next.status === 'all') delete next.status;
    return next;
  },
  custom: ({ base, http, normalizeParams }) => ({
    bulk: messFoodingBulkApi,
    getUtils: (params = {}) =>
      http.get('/api/mess-fooding/mess-fooding-util/mess-fooding-debited-util/', {
        params: normalizeParams(params),
      }),
    getDisbursementSummary: (params = {}) => http.get(`${base}/summary/`, { params }),
    exportExcel: async (params = {}) => {
      const url = `${BaseURL}${base}/export-excel/${serializeParams(params)}`;
      const response = await authenticatedFetch(url, { method: 'GET' });
      return downloadBlobResponse(response, 'Mess_Fooding_Collection.xlsx');
    },
  }),
});

export const messFoodingCollectionApi = {
  ...baseApi,
  getDetail: baseApi.getById,
};

export const messFoodingDebitedApi = messFoodingCollectionApi;
export default messFoodingCollectionApi;
