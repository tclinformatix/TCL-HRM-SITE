import { createCrudApi } from '@/core';
import { INDUSTRY_CONFIG } from '../config/module.config';

const baseApi = createCrudApi(INDUSTRY_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/detail/',
  transformListParams: (params) => {
    const next = { ...params };
    delete next.company_id;
    return next;
  },
  custom: ({ base, http }) => ({
    getById: async (id, params = {}) => {
      try {
        return await http.get(`${base}/${id}/`, { params });
      } catch (_) {}

      try {
        return await http.get(`${base}/${id}/get/`, { params });
      } catch (_) {}

      const listData = await baseApi.get({ page: 1, page_size: 100 });
      const results = listData?.results || (Array.isArray(listData) ? listData : []);
      const item = results.find((r) => String(r.id) === String(id));
      if (item) return item;
      throw new Error(`Industry #${id} not found`);
    },
  }),
});

export const industryApi = baseApi;

export default industryApi;
