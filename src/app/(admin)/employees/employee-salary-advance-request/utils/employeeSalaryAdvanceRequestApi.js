import { createCrudApi } from '@/core';

export const employeeSalaryAdvanceRequestApi = createCrudApi(
  '/api/service_payroll/salary-advances/employee',
  {
    utilsPath: '/fetch-employee-utils/',
    listPath: '/fetch-employee-salary-advance/',
    detailPath: '/fetch_advance/',
    updateMethod: 'put',
    defaultPageSize: 10,
    transformListParams: (params) => ({ page: 1, ...params }),
    custom: ({ base, http }) => ({
      submit: (id) => http.post(`${base}/${id}/submit/`),

      /**
       * The two caps on an advance against `recoveryStartPeriod` — basic salary and the
       * period's projected net pay — with the projection they come from.
       */
      getAdvanceHeadroom: ({ recoveryStartPeriod, excludeAdvance } = {}) =>
        http.get(`${base}/advance-headroom/`, {
          params: {
            recovery_start_period: recoveryStartPeriod,
            ...(excludeAdvance ? { exclude_advance: excludeAdvance } : {}),
          },
        }),

      getPortfolio: () => http.get(`${base}/my-portfolio/`),
    }),
  }
);

export default employeeSalaryAdvanceRequestApi;
