import { http, normalizeParams } from '@/utils/httpClient';
import { LEAVE_BALANCE_CONFIG } from '../config/module.config';

const BASE = LEAVE_BALANCE_CONFIG.apiBasePath;

/**
 * REST API client for Leave Balance module.
 * Fully standardized on centralized http client with automatic JWT refresh and error bubbling.
 */
export const leaveBalanceApi = {
  /**
   * Fetch utility dropdown options (companies, leave policies, employees)
   */
  getUtils: (params = {}) =>
    http.get(`${BASE}/utils/`, { params: normalizeParams(params) }),

  /**
   * Fetch paginated list of employee leave balances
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
   * Fetch single leave balance detail
   */
  getById: (id, options = {}) => http.get(`${BASE}/${id}/detail/`, options),

  /**
   * Create a new employee leave balance
   */
  create: (data) => http.post(`${BASE}/create/`, data),

  /**
   * Update an existing leave balance
   */
  update: (id, data) => http.patch(`${BASE}/${id}/update/`, data),

  /**
   * Carry forward an individual employee leave balance
   */
  carryForward: (id) => http.post(`${BASE}/${id}/carry-forward/`),

  /**
   * Bulk carry forward employee leave balances
   */
  bulkCarryForward: (data) => http.post(`${BASE}/bulk-carry-forward/`, data),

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

export default leaveBalanceApi;
