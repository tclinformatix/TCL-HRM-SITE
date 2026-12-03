import { createCrudApi } from '@/core';
import { http, normalizeParams } from '@/utils/httpClient';
import { PAY_PERIOD_CONFIG } from '../config/module.config';

const ROOT = PAY_PERIOD_CONFIG.apiBasePath;

export const payPeriodApi = createCrudApi(ROOT, {
  listPath: '/fetch/',
  detailPath: '/fetch-pay-period/',
  updateMethod: 'put',
  defaultPageSize: 20,
  custom: ({ base }) => ({
    getUtils: (paramsOrStatic = { static: 'true' }) => {
      const params =
        typeof paramsOrStatic === 'string'
          ? { static: paramsOrStatic }
          : normalizeParams(paramsOrStatic);
      return http.get(`${base}/utils/`, { params });
    },

    getDetails: (pk) => http.get(`${base}/${pk}/fetch-pay-period/`),

    /**
     * Single-call dashboard payload for `/payroll/pay-period/[id]`.
     */
    getDashboard: (pk) => http.get(`${base}/${pk}/dashboard/`),

    generatePeriods: (data) => http.post(`${base}/generate-periods/`, data),

    bulkStatusUpdate: (data) => http.patch(`${base}/bulk-status-update/`, data),
  }),
});

export default payPeriodApi;
