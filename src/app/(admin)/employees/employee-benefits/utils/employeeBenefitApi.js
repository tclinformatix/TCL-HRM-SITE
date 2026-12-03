import { createCrudApi, createBulkApi } from '@/core';
import BaseURL from '@/components/utils/BaseURL';
import { EMPLOYEE_BENEFITS_CONFIG } from '../config/module.config';

export const employeeBenefitBulkApi = createBulkApi(
  `${EMPLOYEE_BENEFITS_CONFIG.apiBasePath}/bulk`,
  BaseURL
);

export const employeeBenefitApi = createCrudApi(EMPLOYEE_BENEFITS_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    bulk: employeeBenefitBulkApi,

    bulkCreate: (payload) => http.post(`${base}/bulk-create/`, payload),
  }),
});

export const employeeAllowanceApi = employeeBenefitApi;
export default employeeBenefitApi;
