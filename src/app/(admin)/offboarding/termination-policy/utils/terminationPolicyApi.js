import { createCrudApi } from '@/core';
import { TERMINATION_POLICY_CONFIG } from '../config/module.config';

export const terminationPolicyApi = createCrudApi(TERMINATION_POLICY_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
});

export default terminationPolicyApi;
