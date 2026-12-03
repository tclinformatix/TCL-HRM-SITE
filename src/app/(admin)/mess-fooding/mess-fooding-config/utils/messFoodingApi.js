import { createCrudApi } from '@/core';
import { MESS_FOODING_CONFIG } from '../config/module.config';

const baseApi = createCrudApi(MESS_FOODING_CONFIG.apiBasePath, {
  listPath: '/list/',
  detailPath: '/details/',
  defaultPageSize: 20,
  transformListParams: (params) => ({ page: 1, ...params }),
  custom: ({ http, normalizeParams }) => ({
    getUtils: (params = {}) => {
      const resolvedParams =
        typeof params === 'string' || typeof params === 'number'
          ? { company_id: String(params), location: 'true' }
          : normalizeParams(params);
      return http.get('/api/mess-fooding/mess-fooding-util/util/', { params: resolvedParams });
    },
  }),
});

export const messFoodingApi = {
  ...baseApi,
  getDetail: baseApi.getById,
};

export default messFoodingApi;