import { http } from '@/utils/httpClient';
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
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (resolvedParams.companyId) {
      resolvedParams.company_id = resolvedParams.companyId;
      delete resolvedParams.companyId;
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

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

    const resolvedParams = { ...paramsObj };
    if (resolvedParams.companyId) {
      resolvedParams.company_id = resolvedParams.companyId;
      delete resolvedParams.companyId;
    }
    if (resolvedParams.pageSize) {
      resolvedParams.page_size = resolvedParams.pageSize;
      delete resolvedParams.pageSize;
    }

    return http.get(`${BASE}/fetch/`, { params: resolvedParams });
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
   * Record History & Model History audit logs
   */
  getHistory: (id = null) =>
    http.get(id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`),
};

export default leavePolicyApi;
