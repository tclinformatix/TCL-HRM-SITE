import { createCrudApi } from '@/core';
import { MY_RESIGNATION_CONFIG } from '../config/module.config';

export const myResignationRequestApi = createCrudApi(MY_RESIGNATION_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  includeHistory: false,
  custom: ({ base, http }) => ({
    cancel: (id) => http.patch(`${base}/${id}/cancel/`),
    submit: (id) => http.post(`${base}/${id}/submit/`),
  }),
});

export default myResignationRequestApi;
