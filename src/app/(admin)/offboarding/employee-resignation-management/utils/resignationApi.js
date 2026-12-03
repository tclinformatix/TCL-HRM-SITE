import { createCrudApi } from '@/core';
import { RESIGNATION_CONFIG } from '../config/module.config';

export const resignationApi = createCrudApi(RESIGNATION_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  custom: ({ base, http }) => ({
    cancel: (id) => http.patch(`${base}/${id}/cancel/`),
    submit: (id) => http.post(`${base}/${id}/submit/`),
  }),
});

export default resignationApi;
