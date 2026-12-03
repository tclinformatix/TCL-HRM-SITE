import { createCrudApi } from '@/core';
import { MY_ADVANCES_CONFIG } from '../config/module.config';

const BASE = MY_ADVANCES_CONFIG.apiBasePath;

export const myAdvanceApi = createCrudApi(BASE, {
  listPath: '/fetch-employee-salary-advance/',
  detailPath: '/fetch_advance/',
  includeHistory: false,
  includeUtils: false,
  defaultPageSize: 10,
  custom: ({ base, http, normalizeParams }) => ({
    /**
     * Fetch employee dropdown utils (pay periods, company defaults).
     */
    getUtils: (params = {}) =>
      http.get(`${base}/fetch-employee-utils/`, {
        params: {
          pay_period: 'true',
          ...normalizeParams(params),
        },
      }),

    /**
     * Fetch full employee borrower portfolio (active, pending, history, summary, next_deduction).
     */
    getPortfolio: () => http.get(`${base}/my-portfolio/`),

    /**
     * Fetch basic-salary and projected-net-pay advance caps for a recovery period.
     */
    getAdvanceHeadroom: ({ recoveryStartPeriod, excludeAdvance } = {}) =>
      http.get(`${base}/advance-headroom/`, {
        params: {
          ...(recoveryStartPeriod ? { recovery_start_period: recoveryStartPeriod } : {}),
          ...(excludeAdvance ? { exclude_advance: excludeAdvance } : {}),
        },
      }),

    /**
     * Submit an advance request for managerial approval.
     */
    submit: (id) => http.post(`${base}/${id}/submit/`),
  }),
});

export default myAdvanceApi;
