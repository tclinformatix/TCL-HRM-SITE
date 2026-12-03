import { createCrudApi } from '@/core';
import { RESIGNATION_POLICY_CONFIG } from '../config/module.config';

export const resignationPolicyApi = createCrudApi(RESIGNATION_POLICY_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
});

export default resignationPolicyApi;
