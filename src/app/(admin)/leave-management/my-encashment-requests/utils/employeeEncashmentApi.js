import { http, normalizeParams } from '@/utils/httpClient';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from '../config/module.config';

const BASE = MY_ENCASHMENT_REQUESTS_CONFIG.apiBasePath;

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
  get: (paramsOrPage = {}, pageSize = 20, search = '', filters = {}) => {
    const paramsObj =
      typeof paramsOrPage === 'object' && paramsOrPage !== null
        ? { ...paramsOrPage }
        : {
            page: paramsOrPage,
            page_size: pageSize,
            search,
            ...filters,
          };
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
};

export default employeeEncashmentApi;
