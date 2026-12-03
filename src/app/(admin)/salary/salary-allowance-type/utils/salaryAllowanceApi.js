import { createCrudApi } from '@/core';
import { SALARY_ALLOWANCE_CONFIG } from '../config/module.config';

export const salaryAllowanceApi = createCrudApi(SALARY_ALLOWANCE_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
});

export default salaryAllowanceApi;
