import { createCrudApi } from '@/core';
import { WORKSHIFTS_CONFIG } from '../config/module.config';

export const workShiftApi = createCrudApi(WORKSHIFTS_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  custom: ({ base, http, normalizeParams }) => ({
    fetchEmployees: ({ workShiftId, id, page = 1, page_size, pageSize, ...rest } = {}) =>
      http.get(`${base}/${workShiftId ?? id}/fetch-workshift-employees/`, {
        params: normalizeParams({ page, page_size: page_size ?? pageSize ?? 10, ...rest }),
      }),
  }),
});

export default workShiftApi;
