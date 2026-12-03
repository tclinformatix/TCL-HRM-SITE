import { createCrudApi } from '@/core';
import { SIGNATORY_LAYERS_CONFIG } from '../config/module.config';

/**
 * REST API client for Leave Signatory Layers module.
 * Built on standardized createCrudApi + httpClient.
 */
export const signatoryLayerApi = createCrudApi(SIGNATORY_LAYERS_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/detail/',
  defaultPageSize: 20,
  paramKeyMap: {
    policyId: 'policy_id',
    departmentSearch: 'department_search',
  },
  custom: ({ base, http, normalizeParams }) => ({
    /**
     * Step 1: Fetch companies drill-down list
     */
    fetchCompanies: (params = {}) =>
      http.get(`${base}/fetch-companies/`, { params: normalizeParams(params) }),

    /**
     * Step 2: Fetch locations drill-down list for a company
     */
    fetchLocations: (params = {}) =>
      http.get(`${base}/fetch-locations/`, { params: normalizeParams(params) }),

    /**
     * Step 3: Fetch leave types for a company & location
     */
    fetchLeaveTypes: (params = {}) =>
      http.get(`${base}/fetch-leave-types/`, { params: normalizeParams(params) }),

    /**
     * Step 4: Fetch signatories for company, location, policy, and optional department
     */
    fetchSignatories: (params = {}) =>
      http.get(`${base}/fetch/`, { params: normalizeParams(params) }),

    /**
     * Bulk create signatory layers
     */
    bulkCreate: (data) => http.post(`${base}/bulk-create/`, data),
  }),
});

export default signatoryLayerApi;
