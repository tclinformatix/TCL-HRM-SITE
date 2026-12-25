import { createCrudApi } from '@/core';
import { SALARY_DEDUCTION_CONFIG } from '../config/module.config';

export const salaryDeductionApi = createCrudApi(SALARY_DEDUCTION_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
});

export default salaryDeductionApi;
