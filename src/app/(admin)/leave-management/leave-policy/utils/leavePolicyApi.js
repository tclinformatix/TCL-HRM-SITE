import { http, normalizeParams } from '@/utils/httpClient';
import { LEAVE_POLICY_CONFIG } from '../config/module.config';

const BASE = LEAVE_POLICY_CONFIG.apiBasePath;

/**
 * REST API client for Leave Policy module.
 * Fully standardized on centralized http client with automatic JWT refresh and error bubbling.
 */
export const leavePolicyApi = {
  /**
   * Fetch utility dropdown options (companies, etc.)
   */
  getUtils: (params = {}) =>
    http.get(`${BASE}/utils/`, { params: normalizeParams(params) }),

  /**
   * Fetch paginated list of leave policies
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

    return http.get(`${BASE}/fetch/`, { params: normalizeParams(paramsObj) });
  },

  /**
   * Fetch single leave policy detail
   */
  getById: (id, options = {}) => http.get(`${BASE}/${id}/detail/`, options),

  /**
   * Create a new leave policy
   */
  create: (data) => http.post(`${BASE}/create/`, data),

  /**
   * Update an existing leave policy
   */
  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  /**
   * Delete a leave policy
   */
  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  /**
   * Record History audit logs
   */
  getHistory: (id = null) =>
    http.get(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),

  /**
   * Model-level Feature Audit History logs (wired by useCrudList / CrudListPage)
   */
  getModelHistory: () => http.get(`${BASE}/model-history/`),
};

export default leavePolicyApi;
