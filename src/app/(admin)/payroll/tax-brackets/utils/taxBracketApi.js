import { createCrudApi } from '@/core';
import { http, normalizeParams } from '@/utils/httpClient';
import { TAX_BRACKETS_CONFIG } from '../config/module.config';

const ROOT = TAX_BRACKETS_CONFIG.apiBasePath;

export const taxBracketApi = createCrudApi(ROOT, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  updateMethod: 'patch',
  defaultPageSize: 20,
  custom: ({ base }) => ({
    getUtils: (paramsOrStatic = { static: 'true' }) => {
      const params =
        typeof paramsOrStatic === 'string'
          ? { static: paramsOrStatic }
          : normalizeParams(paramsOrStatic);
      return http.get(`${base}/utils/`, { params });
    },

    list: (companyId, pageSize = 20, page = 1, filters = {}) =>
      http.get(`${base}/fetch-all/`, {
        params: normalizeParams({
          ...(filters || {}),
          company_id: companyId,
          page_size: pageSize,
          page,
        }),
      }),

    getDetails: (pk) => http.get(`${base}/${pk}/details/`),
  }),
});

export default taxBracketApi;
