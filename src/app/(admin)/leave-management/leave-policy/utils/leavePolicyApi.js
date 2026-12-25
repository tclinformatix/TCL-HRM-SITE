import { createCrudApi } from '@/core';
import { LEAVE_POLICY_CONFIG } from '../config/module.config';

/**
 * REST API client for Leave Policy module.
 * Built on standardized createCrudApi + httpClient with automatic JWT refresh.
 */
export const leavePolicyApi = createCrudApi(LEAVE_POLICY_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/detail/',
  defaultPageSize: 20,
});

export default leavePolicyApi;
