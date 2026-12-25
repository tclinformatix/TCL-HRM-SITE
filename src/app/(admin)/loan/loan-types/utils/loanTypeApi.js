import { createCrudApi } from '@/core';
import { LOAN_TYPES_CONFIG } from '../config/module.config';

export const loanTypeApi = createCrudApi(LOAN_TYPES_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
});

export default loanTypeApi;
