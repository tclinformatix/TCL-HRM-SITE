import { http } from '@/utils/httpClient';
import { SIGNATORY_LAYERS_CONFIG } from '../config/module.config';

const BASE = SIGNATORY_LAYERS_CONFIG.apiBasePath;

/**
 * Standardizes parameter names for pagination and foreign keys.
 */
const resolveParams = (params = {}) => {
  const resolved = { ...params };
  if (resolved.companyId) {
    resolved.company_id = resolved.companyId;
    delete resolved.companyId;
  }
  if (resolved.locationId) {
    resolved.location_id = resolved.locationId;
    delete resolved.locationId;
  }
  if (resolved.policyId) {
    resolved.policy_id = resolved.policyId;
    delete resolved.policyId;
  }
  if (resolved.departmentId) {
    resolved.department_id = resolved.departmentId;
    delete resolved.departmentId;
  }
  if (resolved.pageSize) {
    resolved.page_size = resolved.pageSize;
    delete resolved.pageSize;
  }
  if (resolved.departmentSearch) {
    resolved.department_search = resolved.departmentSearch;
    delete resolved.departmentSearch;
  }
  return resolved;
};

/**
 * REST API client for Leave Signatory Layers module.
 * Fully standardized on centralized http client with automatic JWT refresh and error bubbling.
 */
export const signatoryLayerApi = {
  /**
   * Step 1: Fetch companies drill-down list
   */
  fetchCompanies: (params = {}) =>
    http.get(`${BASE}/fetch-companies/`, { params: resolveParams(params) }),

  /**
   * Step 2: Fetch locations drill-down list for a company
   */
  fetchLocations: (params = {}) =>
    http.get(`${BASE}/fetch-locations/`, { params: resolveParams(params) }),

  /**
   * Step 3: Fetch leave types for a company & location
   */
  fetchLeaveTypes: (params = {}) =>
    http.get(`${BASE}/fetch-leave-types/`, { params: resolveParams(params) }),

  /**
   * Step 4: Fetch signatories for company, location, policy, and optional department
   */
  fetchSignatories: (params = {}) =>
    http.get(`${BASE}/fetch/`, { params: resolveParams(params) }),

  /**
   * Alias get to fetchSignatories (supports object payload or legacy positional arguments)
   */
  get: (companyIdOrParams = {}, page = 1, pageSize = 20, search = '', filters = {}) => {
    let paramsObj = {};
    if (typeof companyIdOrParams === 'object' && companyIdOrParams !== null) {
      paramsObj = { ...companyIdOrParams };
    } else {
      paramsObj = {
        company_id: companyIdOrParams,
        page,
        page_size: pageSize,
        search,
        ...filters,
      };
    }
    return http.get(`${BASE}/fetch/`, { params: resolveParams(paramsObj) });
  },

  /**
   * Fetch utility dropdown options (companies, leave policies, locations, departments, employees)
   */
  getUtils: (params = {}) =>
    http.get(`${BASE}/utils/`, { params: resolveParams(params) }),

  /**
   * Fetch single signatory layer detail
   */
  getById: (id, options = {}) =>
    http.get(`${BASE}/${id}/detail/`, options),

  /**
   * Create a new signatory layer
   */
  create: (data) =>
    http.post(`${BASE}/create/`, data),

  /**
   * Bulk create signatory layers
   */
  bulkCreate: (data) =>
    http.post(`${BASE}/bulk-create/`, data),

  /**
   * Update an existing signatory layer
   */
  update: (id, data) =>
    http.patch(`${BASE}/${id}/update/`, data),

  /**
   * Delete a signatory layer
   */
  delete: (id) =>
    http.delete(`${BASE}/${id}/delete/`),

  /**
   * Record History & Model History audit logs
   */
  getHistory: (id = null) =>
    http.get(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),
};

export default signatoryLayerApi;
