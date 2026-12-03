import { createCrudApi } from '@/core';
import { EMPLOYEE_SALARY_STRUCTURES_CONFIG } from '../config/module.config';

export const employeeSalaryStructureApi = createCrudApi(
  EMPLOYEE_SALARY_STRUCTURES_CONFIG.apiBasePath,
  {
    listPath: '/fetch-all/',
    detailPath: '/details/',
    defaultPageSize: 20,
  }
);

export default employeeSalaryStructureApi;
