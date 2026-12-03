import { createCrudApi } from '@/core';
import { COMPANY_DEPARTMENT_TYPE_CONFIG } from '../config/module.config';

export const companyDepartmentTypeApi = createCrudApi(
  COMPANY_DEPARTMENT_TYPE_CONFIG.apiBasePath,
  {
    listPath: '/fetch-all/',
    detailPath: '/',
    defaultPageSize: 20,
    custom: ({ base, http }) => ({
      getById: async (id, params = {}) => {
        try {
          return await http.get(`${base}/${id}/`, { params });
        } catch (_) {
          const listData = await companyDepartmentTypeApi.get({ page: 1, page_size: 100 });
          const results = listData?.results || (Array.isArray(listData) ? listData : []);
          const item = results.find((r) => String(r.id) === String(id));
          if (item) return item;
          throw new Error(`Department Type #${id} not found`);
        }
      },
    }),
  }
);

export default companyDepartmentTypeApi;
