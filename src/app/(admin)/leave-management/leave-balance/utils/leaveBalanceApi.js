import { createCrudApi } from '@/core';
import { LEAVE_BALANCE_CONFIG } from '../config/module.config';

/**
 * REST API client for Leave Balance module.
 * Built on standardized createCrudApi + httpClient with automatic JWT refresh.
 */
export const leaveBalanceApi = createCrudApi(LEAVE_BALANCE_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/detail/',
  includeDelete: false,
  defaultPageSize: 20,
  custom: ({ base, http }) => ({
    /**
     * Carry forward an individual employee leave balance
     */
    carryForward: (id) => http.post(`${base}/${id}/carry-forward/`),

    /**
     * Bulk carry forward employee leave balances
     */
    bulkCarryForward: (data) => http.post(`${base}/bulk-carry-forward/`, data),
  }),
});

export default leaveBalanceApi;
