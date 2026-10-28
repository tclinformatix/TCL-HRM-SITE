import { http } from '@/utils/httpClient';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from '../config/module.config';

const BASE = MY_ENCASHMENT_REQUESTS_CONFIG.apiBasePath;

const normalizeParams = (params = {}) => {
  if (!params || typeof params !== 'object') return {};
  const resolved = { ...params };
  if (resolved.pageSize) {
    resolved.page_size = resolved.pageSize;
    delete resolved.pageSize;
  }
  return resolved;
};

/**
 * Standardized REST API client for My Encashment Requests module.
 * Fully compliant with @/utils/httpClient standards.
 */
export const employeeEncashmentApi = {
  /**
   * Fetch utility dropdown options (statuses, etc.)
   */
  getUtils: (params = {}) =>
    http.get(`${BASE}/utils/`, { params: normalizeParams(params) }),

  /**
   * Fetch employee encashable calculation and policy eligibility
   */
  getEncashable: () =>
    http.get(`${BASE}/utils/`, { params: { encashable: 'true' } }),

  /**
   * Fetch paginated list of encashment requests for current employee
   */
  get: (paramsOrFirstArg = {}, page = 1, pageSize = 20, search = '', filters = {}) => {
    let paramsObj = {};
    if (typeof paramsOrFirstArg === 'object' && paramsOrFirstArg !== null) {
      paramsObj = { ...paramsOrFirstArg };
    } else {
      paramsObj = {
        page,
        page_size: pageSize,
        search,
        ...filters,
      };
    }
    return http.get(`${BASE}/fetch/`, { params: normalizeParams(paramsObj) });
  },

  /**
   * Fetch full details for a single encashment request
   */
  getById: (id, options = {}) => http.get(`${BASE}/${id}/details/`, options),

  /**
   * Create a new encashment request
   */
  create: (payload) => http.post(`${BASE}/create/`, payload),

  /**
   * Update an existing draft encashment request
   */
  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  /**
   * Cancel an encashment request
   */
  cancel: (id) => http.patch(`${BASE}/${id}/cancel/`, {}),

  /**
   * Submit an encashment request for approval
   */
  submit: (id) => http.post(`${BASE}/${id}/submit/`, {}),

  /**
   * Optional audit history for a single encashment request
   */
  getHistory: (id) => http.get(`${BASE}/${id}/history/`),
};

export default employeeEncashmentApi;
