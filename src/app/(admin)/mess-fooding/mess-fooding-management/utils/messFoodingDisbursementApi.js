import { createCrudApi } from '@/core';

const baseApi = createCrudApi('/api/mess-fooding/mess-fooding-credited', {
  listPath: '/list/',
  detailPath: '/details/',
  defaultPageSize: 20,
  transformListParams: (params) => {
    const next = { page: 1, ...params };
    if (next.status === 'all') delete next.status;
    return next;
  },
  custom: ({ http, normalizeParams }) => ({
    getUtils: (params = {}) =>
      http.get('/api/mess-fooding/mess-fooding-util/mess-fooding-credited-util/', {
        params: normalizeParams(params),
      }),
  }),
});

export const messFoodingDisbursementApi = {
  ...baseApi,
  getDetail: baseApi.getById,
};

export default messFoodingDisbursementApi;
