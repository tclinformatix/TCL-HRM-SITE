import { http, normalizeParams } from '@/utils/httpClient';
import { HR_ENCASHMENT_CONFIG } from '../config/module.config';

const BASE = HR_ENCASHMENT_CONFIG.apiBasePath;

/**
 * REST API client for Employee Encashment Management (HR View).
 * Built on centralized httpClient with automatic silent JWT refresh and error bubbling.
 */
export const hrEncashmentApi = {
  /**
   * Fetch static & cascading utility choices (companies, statuses, employees)
   */
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.employeeId) {
      resolvedParams.employee_id = params.employeeId;
      delete resolvedParams.employeeId;
    }
    return http.get(`${BASE}/utils/`, { params: normalizeParams(resolvedParams) });
  },

  /**
   * Fetch specific employee encashable calculation and policy eligibility
   */
  getEncashable: (params = {}) => {
    const resolvedParams = { encashable: 'true', ...params };
    if (params.employeeId) {
      resolvedParams.employee_id = params.employeeId;
      delete resolvedParams.employeeId;
    }
    return http.get(`${BASE}/utils/`, { params: normalizeParams(resolvedParams) });
  },

  /**
   * Fetch paginated list of encashment requests across company employees
   */
  get: (params = {}) =>
    http.get(`${BASE}/fetch/`, { params: normalizeParams(params) }),

  /**
   * Fetch full details for a single encashment request
   */
  getById: (id, options = {}) => http.get(`${BASE}/${id}/details/`, options),

  /**
   * Create a new encashment request on behalf of an employee
   */
  create: (data) => http.post(`${BASE}/create/`, data),

  /**
   * Update an existing draft encashment request
   */
  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  /**
   * Cancel an encashment request
   */
  cancel: (id) => http.patch(`${BASE}/${id}/cancel/`, {}),

  /**
   * Submit an encashment request for approval
   */
  submit: (id) => http.post(`${BASE}/${id}/submit/`, {}),

  /**
   * Fetch audit log history for a specific encashment record
   */
  getHistory: (id) => http.get(`${BASE}/${id}/history/`),

  /**
   * Fetch global model audit log history for the encashment management module
   */
  getModelHistory: () => http.get(`${BASE}/model-history/`),
};

export default hrEncashmentApi;
