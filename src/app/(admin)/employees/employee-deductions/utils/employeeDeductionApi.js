import { createCrudApi, createBulkApi } from '@/core';
import BaseURL from '@/components/utils/BaseURL';
import { EMPLOYEE_DEDUCTIONS_CONFIG } from '../config/module.config';

export const employeeDeductionBulkApi = createBulkApi(
  `${EMPLOYEE_DEDUCTIONS_CONFIG.apiBasePath}/bulk`,
  BaseURL
);

export const employeeDeductionApi = createCrudApi(EMPLOYEE_DEDUCTIONS_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    bulk: employeeDeductionBulkApi,

    bulkCreate: (payload) => http.post(`${base}/bulk-create/`, payload),
  }),
});

export default employeeDeductionApi;
