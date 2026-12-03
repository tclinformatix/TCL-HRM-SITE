import { createCrudApi } from '@/core';
import { TERMINATION_CONFIG } from '../config/module.config';

export const terminationApi = createCrudApi(TERMINATION_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  transformListParams: (params) => {
    const policy = params.termination_policy || params.notice_period_type;
    if (policy) {
      return { ...params, notice_period_type: policy };
    }
    return params;
  },
  custom: ({ base, http, normalizeParams }) => ({
    getUtils: (params = {}) => {
      const resolvedParams = normalizeParams(params);
      // Guarantee that termination_policy=true is sent when notice_period_type is requested
      if (resolvedParams.notice_period_type && !resolvedParams.termination_policy) {
        resolvedParams.termination_policy = 'true';
      }
      return http.get(`${base}/utils/`, { params: resolvedParams });
    },
    cancel: (id) => http.patch(`${base}/${id}/cancel/`),
    submit: (id) => http.post(`${base}/${id}/submit/`),
  }),
});

export default terminationApi;
