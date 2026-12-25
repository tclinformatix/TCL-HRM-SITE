import { createCrudApi } from '@/core';
import { BONUS_TYPES_CONFIG } from '../config/module.config';

export const bonusTypesApi = createCrudApi(BONUS_TYPES_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
});

export default bonusTypesApi;
