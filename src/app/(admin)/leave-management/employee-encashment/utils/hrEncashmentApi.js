import { createCrudApi } from '@/core';
import { HR_ENCASHMENT_CONFIG } from '../config/module.config';

/**
 * REST API client for Employee Encashment Management (HR View).
 * Built on standardized createCrudApi + httpClient with automatic silent JWT refresh.
 */
export const hrEncashmentApi = createCrudApi(HR_ENCASHMENT_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  paramKeyMap: { employeeId: 'employee_id' },
  custom: ({ base, http, normalizeParams }) => ({
    /**
     * Fetch specific employee encashable calculation and policy eligibility
     */
    getEncashable: (params = {}) =>
      http.get(`${base}/utils/`, {
        params: normalizeParams({ encashable: 'true', ...params }),
      }),

    /**
     * Cancel an encashment request
     */
    cancel: (id) => http.patch(`${base}/${id}/cancel/`, {}),

    /**
     * Submit an encashment request for approval
     */
    submit: (id) => http.post(`${base}/${id}/submit/`, {}),
  }),
});

export default hrEncashmentApi;
